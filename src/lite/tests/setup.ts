import { afterEach, beforeEach } from 'vitest'

// 申请页与帮助页均为静态内容，测试不依赖网络；每次用例前后清空本地存储
beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  localStorage.clear()
})
