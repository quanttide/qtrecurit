import { useState, type FormEvent } from 'react'
import { submitMyRecord, type Candidate } from '../models/candidate'
import type { EvidenceRequirement } from '../models/position'
import { ProviderError } from '../models/provider'

interface Props {
  token: string
  requirement: EvidenceRequirement
  onSubmitted: (candidate: Candidate) => void
  onUnauthorized: (code: string) => void
}

// 一条缺失证据的提交入口：类型从该要求认得的记录类型里选，标题必填。
function EvidenceSubmitForm({ token, requirement, onSubmitted, onUnauthorized }: Props) {
  const recordTypes = requirement.record_types ?? []
  const [open, setOpen] = useState(false)
  const [recordType, setRecordType] = useState(recordTypes[0] ?? '')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) {
      setError('请填写证据标题')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const updated = await submitMyRecord(token, {
        type: recordType,
        title: title.trim(),
        description: description.trim(),
      })
      setOpen(false)
      setTitle('')
      setDescription('')
      onSubmitted(updated)
    } catch (err) {
      if (err instanceof ProviderError && err.status === 401) {
        onUnauthorized(err.code)
        return
      }
      setError('提交失败，请稍后再试')
    } finally {
      setSubmitting(false)
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className="evidenceAction"
        aria-label={`提交证据：${requirement.title}`}
        onClick={() => setOpen(true)}
      >
        提交证据
      </button>
    )
  }

  const idPrefix = `evidence-${requirement.id}`
  return (
    <form className="evidenceForm" onSubmit={handleSubmit}>
      <div className="formRow">
        <label className="formLabel" htmlFor={`${idPrefix}-type`}>
          记录类型
        </label>
        <select
          id={`${idPrefix}-type`}
          className="formInput"
          value={recordType}
          onChange={(event) => setRecordType(event.target.value)}
        >
          {recordTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>
      <div className="formRow">
        <label className="formLabel" htmlFor={`${idPrefix}-title`}>
          证据标题
        </label>
        <input
          id={`${idPrefix}-title`}
          className="formInput"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="例如：客户付费任务交付"
        />
      </div>
      <div className="formRow">
        <label className="formLabel" htmlFor={`${idPrefix}-description`}>
          补充说明
        </label>
        <input
          id={`${idPrefix}-description`}
          className="formInput"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="可选"
        />
      </div>
      {error && (
        <p className="assessError" role="alert">
          {error}
        </p>
      )}
      <div className="formActions">
        <button type="submit" className="assessButton" disabled={submitting}>
          提交
        </button>
        <button type="button" className="assessLinkButton" onClick={() => setOpen(false)}>
          取消
        </button>
      </div>
    </form>
  )
}

export default EvidenceSubmitForm
