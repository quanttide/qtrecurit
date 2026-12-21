package api

import (
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"

	"github.com/quanttide/qtrecurit-provider/internal/store"
)

// queryTokenCollection 是查询凭证的存储集合：一条申请一条凭证记录，只存哈希。
// 申请删除后凭证记录可能残留，但查询时始终以申请是否存在为准，残留凭证不可用。
const queryTokenCollection = "application_tokens"

// queryTokenBytes 是查询凭证的随机熵：32 字节（256 位），
// base64url 无填充编码后 43 字符，猜测空间与申请 ID 的 128 位拉开一个量级。
const queryTokenBytes = 32

// applicationQueryToken 是落在存储里的凭证记录：只绑这一条申请，只存凭证摘要。
type applicationQueryToken struct {
	ApplicationID string `json:"application_id"`
	TokenHash     string `json:"token_hash"`
}

// newQueryToken 生成一条申请的查询凭证明文。
// 明文只在创建响应里回显一次，不落库——库内只留哈希。
func newQueryToken() (string, error) {
	b := make([]byte, queryTokenBytes)
	if _, err := rand.Read(b); err != nil {
		return "", fmt.Errorf("generate query token: %w", err)
	}
	return base64.RawURLEncoding.EncodeToString(b), nil
}

// hashQueryToken 返回凭证的 SHA-256 十六进制摘要。
// 只存摘要：库或备份外泄也拿不到可用的凭证明文。
func hashQueryToken(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}

// queryTokenMatches 以定长比较核对凭证，避免逐字节提前返回的时序差；
// 未签发凭证（哈希为空）与空凭证一律不匹配。
func queryTokenMatches(token, storedHash string) bool {
	if token == "" || storedHash == "" {
		return false
	}
	return subtle.ConstantTimeCompare([]byte(hashQueryToken(token)), []byte(storedHash)) == 1
}

// saveQueryToken 为一条申请落库查询凭证摘要。
func saveQueryToken(st store.Store, applicationID, token string) error {
	record, err := json.Marshal(applicationQueryToken{
		ApplicationID: applicationID,
		TokenHash:     hashQueryToken(token),
	})
	if err != nil {
		return fmt.Errorf("encode query token: %w", err)
	}
	if _, err := st.Create(queryTokenCollection, record); err != nil {
		return fmt.Errorf("create query token: %w", err)
	}
	return nil
}

// lookupQueryTokenHash 找到绑定到该申请的凭证摘要；未签发过返回空串。
func lookupQueryTokenHash(st store.Store, applicationID string) (string, error) {
	data, err := st.List(queryTokenCollection)
	if err != nil {
		return "", err
	}
	var records []applicationQueryToken
	if err := json.Unmarshal(data, &records); err != nil {
		return "", fmt.Errorf("parse query tokens: %w", err)
	}
	for _, record := range records {
		if record.ApplicationID == applicationID {
			return record.TokenHash, nil
		}
	}
	return "", nil
}
