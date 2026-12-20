export interface InquiryPayload {
  name: string
  email: string
  message: string
}

export function createInquiryMailto(payload: InquiryPayload, subject: string) {
  const body = [`Name: ${payload.name}`, `Email: ${payload.email}`, `Message: ${payload.message}`].join('\n\n')
  return `mailto:hello@riwaya.example?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
