import {z} from 'zod'
const text=z.string().trim().min(1)
export const conceptSchema=z.object({id:text,semanticKey:text,category:text,description:text})
export const lexemeSchema=z.object({id:text,language:text,writtenForm:text,reading:text.optional(),partOfSpeech:text,metadata:z.record(text,z.unknown()).default({})})
export const senseSchema=z.object({id:text,lexemeId:text,conceptId:text,usageNotes:text.optional(),preferred:z.boolean()})
export const glossSchema=z.object({senseId:text,language:text,text})
const pack=z.object({id:text,version:z.number().int().positive(),targetLanguage:text,supportedInterfaceLanguages:z.array(text).min(1),
  lexemes:z.array(lexemeSchema),senses:z.array(senseSchema),glosses:z.array(glossSchema)})
export const vocabularySchema=z.object({schemaVersion:z.literal(1),concepts:z.array(conceptSchema).min(1),packs:z.array(pack).min(1)}).superRefine((data,ctx)=>{
  type Path=(number|string)[]
  const issue=(path:Path,message:string)=>ctx.addIssue({code:'custom',path,message})
  function unique(keys:string[],path:Path){
    const seen=new Set<string>()
    keys.forEach((key,i)=>{if(seen.has(key))issue([...path,i],'Duplicate '+key);seen.add(key)})
  }
  unique(data.concepts.map(c=>c.id),['concepts'])
  unique(data.concepts.map(c=>c.semanticKey),['concepts'])
  unique(data.packs.map(p=>p.targetLanguage),['packs'])
  data.packs.forEach((p,i)=>{
    const path=['packs',i]
    unique(p.lexemes.map(l=>l.id),[...path,'lexemes'])
    unique(p.senses.map(s=>s.id),[...path,'senses'])
    unique(p.glosses.map(g=>JSON.stringify([g.senseId,g.language])),[...path,'glosses'])
    unique(p.supportedInterfaceLanguages,[...path,'supportedInterfaceLanguages'])
    p.lexemes.forEach((l,j)=>{
      if(l.language!==p.targetLanguage)issue([...path,'lexemes',j,'language'],'Expected '+p.targetLanguage)
      if(l.language==='ja'&&(!l.reading||!/^[ぁ-ゖァ-ヺー・\s]+$/u.test(l.reading)))issue([...path,'lexemes',j,'reading'],'Expected a Japanese kana reading')
    })
    p.senses.forEach((s,j)=>{
      if(!p.lexemes.some(l=>l.id===s.lexemeId))issue([...path,'senses',j,'lexemeId'],'Unknown lexeme '+s.lexemeId)
      if(!data.concepts.some(c=>c.id===s.conceptId))issue([...path,'senses',j,'conceptId'],'Unknown concept '+s.conceptId)
      for(const lang of p.supportedInterfaceLanguages)if(!p.glosses.some(g=>g.senseId===s.id&&g.language===lang))issue([...path,'glosses'],'Missing '+lang+' gloss for '+s.id)
    })
    p.glosses.forEach((g,j)=>{
      if(!p.senses.some(s=>s.id===g.senseId))issue([...path,'glosses',j,'senseId'],'Unknown sense '+g.senseId)
      if(!p.supportedInterfaceLanguages.includes(g.language))issue([...path,'glosses',j,'language'],'Unsupported gloss language')
    })
    for(const c of data.concepts)if(p.senses.filter(s=>s.conceptId===c.id&&s.preferred).length!==1)
      issue([...path,'senses'],'Expected one preferred sense for '+c.id+' in '+p.targetLanguage)
  })
})
