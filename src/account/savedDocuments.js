import { generate, material } from '../documents/generate.js'

// Old editions store structured fields. Preserve their original values, including intentional blanks.
export function fromSaved(fields,index,company,job) {
  if (index === 1) return fields.answers.map(a => ({title:a.question,text:a.text,selected:0}))
  const profile = { ...fields, experiences:fields.projects, certificates:fields.certificates ?? [], languages:fields.languages ?? [] }
  const draft = generate(material(profile,null,company),company,{...job,title:fields.headline ?? job.title})
  return index === 0 ? draft.resume : draft.portfolio
}
