import Image from 'next/image'
import Link from 'next/link'

const MODULES = [
  {
    title: 'Büro & Dienstplan',
    text: 'Kunden, Objekte und Mitarbeiter verbinden. Wiederkehrende Einsätze planen und Änderungen im Team bearbeiten.',
  },
  {
    title: 'Mitarbeiter-App',
    text: 'Eigene Einsätze am Handy ansehen, Zeiten erfassen und Vorher-/Nachher-Fotos beim Auftrag dokumentieren.',
  },
  {
    title: 'Besichtigung & Angebot',
    text: 'Räume, Flächen und Reinigungsbedarf aufnehmen. Daraus die Kalkulation und ein Angebot als PDF erstellen.',
  },
  {
    title: 'Rechnungen & Kundenportal',
    text: 'Leistungen prüfen, Rechnungen vorbereiten und freigegebene Nachweise im eigenen Kundenzugang bereitstellen.',
  },
] as const

export function TaktProductSection() {
  return (
    <section className="alcor-surface" aria-labelledby="takt-title">
      <div className="container-fluid alcor-section">
        <div className="alcor-section-head">
          <div>
            <p className="alcor-eyebrow">Software aus eigener Entwicklung</p>
            <h2 id="takt-title">
              Takt für Reinigungsbetriebe.
              <br />
              Vom Büro bis zum Objekt.
            </h2>
          </div>
          <p>
            Jedes Reinigungsunternehmen erhält seinen eigenen Betriebszugang. Büro,
            Mitarbeiter und Kunden arbeiten mit den für ihre Aufgaben vorgesehenen
            Ansichten.
          </p>
        </div>
        <div className="grid items-start gap-8 xl:grid-cols-[1.15fr_1fr]">
          <figure className="min-w-0">
            <Image
              src="/media/takt-dienstplan-2026-12.jpg"
              alt="Takt-Büroansicht mit Dienstplan und gekennzeichneten Beispieldaten"
              width={1363}
              height={760}
              sizes="(min-width:1280px) 55vw,95vw"
              className="border-line h-auto w-full rounded-lg border"
            />
            <figcaption className="text-paper-mute mt-3 text-sm">
              Originalansicht aus dem Testbetrieb · ausschließlich Beispieldaten
            </figcaption>
          </figure>
          <div>
            <div className="grid gap-6 sm:grid-cols-2">
              {MODULES.map((item) => (
                <div key={item.title} className="border-line min-w-0 border-t pt-5">
                  <h3 className="mb-3 text-xl font-semibold">{item.title}</h3>
                  <p className="text-paper-mute text-base leading-relaxed">{item.text}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/referenzen/buero-reinigung" className="alcor-button">
                Funktionen und Ansichten ansehen
              </Link>
              <Link href="/kontakt" className="alcor-button alcor-button-outline">
                Vorführung bei Robert anfragen
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

const VIEWS = [
  {
    src: '/media/takt-besichtigung-2026-12.webp',
    alt: 'Takt-Besichtigung mit Fläche, Räumen und Kalkulation eines Testobjekts',
    title: 'Besichtigung und Kalkulation',
    text: 'Angaben vor Ort aufnehmen und den Umfang für das Angebot vorbereiten.',
    width: 700,
    height: 939,
  },
  {
    src: '/media/takt-fotonachweis-2026-12.webp',
    alt: 'Takt-Mitarbeiter-App mit getrennten Aufnahmebereichen für Vorher- und Nachher-Fotos',
    title: 'Vorher-/Nachher-Fotos',
    text: 'Den Zustand getrennt dokumentieren. Fotos bleiben beim Einsatz und werden automatisch verkleinert.',
    width: 600,
    height: 1298,
  },
] as const

export function TaktProductGallery() {
  return (
    <section
      className="container-fluid alcor-section border-line border-t"
      aria-labelledby="takt-views-title"
    >
      <div className="alcor-section-head">
        <div>
          <p className="alcor-eyebrow">Einblicke in die Anwendung</p>
          <h2 id="takt-views-title">
            So greifen die Bereiche
            <br />
            ineinander.
          </h2>
        </div>
        <p>
          Die Originalaufnahmen zeigen die Anwendung mit Beispieldaten. Für eine
          persönliche Vorführung mit Blick auf Ihren eigenen Ablauf wenden Sie sich direkt
          an Robert.
        </p>
      </div>
      <div className="grid items-start gap-8 md:grid-cols-2">
        {VIEWS.map((view) => (
          <figure key={view.src} className="min-w-0">
            <div className="border-line flex min-h-0 items-start justify-center overflow-hidden rounded-lg border bg-white">
              <Image
                src={view.src}
                alt={view.alt}
                width={view.width}
                height={view.height}
                sizes="(min-width:768px) 46vw,95vw"
                className="h-auto max-h-[44rem] w-auto max-w-full object-contain object-top"
              />
            </div>
            <figcaption className="mt-5">
              <h3 className="mb-2 text-xl font-semibold">{view.title}</h3>
              <p className="text-paper-mute text-base leading-relaxed">{view.text}</p>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-4">
        <a
          href="https://reinigung.webdesign-alcor.at/"
          target="_blank"
          rel="noopener noreferrer"
          className="alcor-button"
        >
          Alle Takt-Funktionen kennenlernen
        </a>
        <Link href="/kontakt" className="alcor-button alcor-button-outline">
          Persönliche Vorführung anfragen
        </Link>
      </div>
    </section>
  )
}
