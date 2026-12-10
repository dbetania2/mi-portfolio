export type TechCategory = 'Frontend' | 'Backend' | 'Tools' | 'Automatización'

export const TECH_CATEGORIES: TechCategory[] = [
  'Frontend',
  'Backend',
  'Tools',
  'Automatización',
]

// Respaldo local: solo incluye archivos PNG que existen físicamente en public/icons/tech/
export const techIcons: Record<string, string> = {
  'Aseprite':          '/icons/tech/aseprite.png',
  'Next.js':           '/icons/tech/nextjs.png',
  'React':             '/icons/tech/react.png',
  'TypeScript':        '/icons/tech/typescript.png',
  'Python':            '/icons/tech/python.png',
  'Flask':             '/icons/tech/flask.png',
  'Supabase':          '/icons/tech/supabase.png',
  'Node.js':           '/icons/tech/node.png',
  'PowerBI':           '/icons/tech/powerbi.png',
  'JavaScript':        '/icons/tech/javascript.png',
  'Activepieces':      '/icons/tech/activepieces.png',
  'Gemini':            '/icons/tech/gemini.png',
  'Groq':              '/icons/tech/groq.png',
  'Google App Script': '/icons/tech/appscript.png',
  'Figma':             '/icons/tech/figma.png',
}

export const techCategories: Record<string, TechCategory> = {
  'Next.js':           'Frontend',
  'React':             'Frontend',
  'TypeScript':        'Frontend',
  'JavaScript':        'Frontend',
  'CSS':               'Frontend',
  'Python':            'Backend',
  'Flask':             'Backend',
  'Supabase':          'Backend',
  'Node.js':           'Backend',
  'Git':               'Tools',
  'Aseprite':          'Tools',
  'PowerBI':           'Tools',
  'Figma':             'Tools',
  'Make':              'Automatización',
  'Activepieces':      'Automatización',
  'Gemini':            'Automatización',
  'Groq':              'Automatización',
  'Google App Script': 'Automatización',
  'Zapier':            'Automatización',
  'n8n':               'Automatización',
  'Selenium':          'Automatización',
}
