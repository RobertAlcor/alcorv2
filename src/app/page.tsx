import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Hero } from '@/components/sections/hero'
import { SelectedProjects } from '@/components/sections/selected-projects'
import { TaktProductSection } from '@/components/sections/takt-product'
import { BentoGrid } from '@/components/sections/bento-grid'
import { WebsiteServicesSection } from '@/components/sections/website-services'
import { SelectionSection } from '@/components/sections/selection-section'
import { ProcessSection } from '@/components/sections/process-section'
import { PricingCards } from '@/components/sections/pricing-card'
import { FaqSection } from '@/components/sections/faq-accordion'
import { CtaBand } from '@/components/sections/cta-band'
import { PostCard } from '@/components/blog/post-card'
import { getAllPosts } from '@/lib/blog'
import { PAGE_META } from '@/lib/seo-metadata'
import { SeoCareSection } from '@/components/sections/seo-care'

export const metadata = PAGE_META.home

export default async function HomePage() {
  const allPosts = await getAllPosts()
  const guideSlugs = [
    'website-kosten-wien-2026',
    'homepage-erstellen-lassen-wien',
    'webdesigner-wien-auswaehlen',
  ]
  const posts = guideSlugs.flatMap((slug) => {
    const post = allPosts.find((item) => item.slug === slug)
    return post ? [post] : []
  })

  return (
    <>
      <Hero />
      <SeoCareSection />
      <SelectedProjects />
      <TaktProductSection />
      <BentoGrid />
      <WebsiteServicesSection />
      <SelectionSection />
      <CtaBand />
      <ProcessSection />

      <section className="alcor-surface">
        <div className="container-fluid alcor-section">
          <div className="alcor-section-head">
            <div>
              <p className="alcor-eyebrow">Drei klare Pakete</p>
              <h2>
                Einfach starten.
                <br />
                Oder größer denken.
              </h2>
            </div>
            <p>
              Basis kostet 599 € fix, Business beginnt bei 1.490 € und Premium bei 2.490
              €. Leistungen und Zusatzkosten werden vor Projektbeginn schriftlich
              festgehalten.
            </p>
          </div>
          <PricingCards />
        </div>
      </section>

      {posts.length > 0 && (
        <section className="container-fluid alcor-section">
          <div className="alcor-section-head">
            <div>
              <p className="alcor-eyebrow">Vor der Entscheidung</p>
              <h2>
                Was kostet das?
                <br />
                Und worauf kommt es an?
              </h2>
            </div>
            <Link href="/blog" className="alcor-text-link">
              Alle Beiträge <ArrowRight aria-hidden="true" size={20} />
            </Link>
          </div>
          <div className="alcor-journal-grid">
            {posts.map((post) => (
              <PostCard post={post} key={post.slug} />
            ))}
          </div>
        </section>
      )}

      <FaqSection />
      <CtaBand title="Was soll Ihre Website für Sie verändern?" />
    </>
  )
}
