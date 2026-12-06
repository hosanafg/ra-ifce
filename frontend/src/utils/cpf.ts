export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '').slice(0, 11)
}

export function formatCpf(value: string): string {
  const digits = onlyDigits(value)
  if (digits.length <= 3) return digits
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`
}

export function formatCpfOrLogin(login: string): string {
  const digits = login.replace(/\D/g, '')
  if (digits.length === 11 && /^\d{11}$/.test(login)) {
    return formatCpf(digits)
  }
  return login
}

export function maskCpfOrLogin(login: string): string {
  const digits = login.replace(/\D/g, '')
  if (digits.length === 11 && /^\d{11}$/.test(login)) {
    return `${digits.slice(0, 3)}.***.***-*${digits.slice(10)}`
  }
  return login
}

export function isValidCpf(value: string): boolean {
  const cpf = value.replace(/\D/g, '')
  if (cpf.length !== 11) return false
  if (/^(\d)\1{10}$/.test(cpf)) return false

  for (let t = 9; t < 11; t++) {
    let sum = 0
    for (let i = 0; i < t; i++) {
      sum += Number(cpf[i]) * (t + 1 - i)
    }
    let digit = (sum * 10) % 11
    if (digit === 10) digit = 0
    if (digit !== Number(cpf[t])) return false
  }
  return true
}

