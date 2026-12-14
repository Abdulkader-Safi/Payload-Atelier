import { AtelierJsonLd } from '@binafold/payload-atelier/next'
import config from '@payload-config'

// A host route the plugin doesn't own (FR-SCHEMA-06): its Article joins the site's graph.
export default function BlogPost() {
  return (
    <main>
      <AtelierJsonLd
        config={config}
        locale="en"
        nodes={({ organization, origin }) => [{ '@id': `${origin}/blog/hello#article`, '@type': 'Article', author: organization, headline: 'Hello', publisher: organization }]}
      />
      <h1>Hello</h1>
    </main>
  )
}
