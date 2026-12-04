import JA from "../data/about_ja.json";
import { Fragment } from "react";

interface Section {
  icon: string;
  title: string;
  body: string;
}
interface Source {
  label: string;
  url: string;
}
interface Content {
  title: string;
  intro: string;
  sections: Section[];
  footer: string;
  sourcesTitle: string; // CHANGED: data source links
  sources: Source[]; // CHANGED: data source links
  contactPrompt: string;
  contactLabel: string;
}

const EMAIL = "krupka.ua@gmail.com"; // CHANGED: contact address

export function AboutTab() {
  const c: Content = JA as unknown as Content; // 日本語専用
  return (
    <div className="about">
      <h1 className="about__title">{c.title}</h1>
      <p className="about__intro">{c.intro}</p>
      <div className="about__grid">
        {c.sections.map((s, i) => (
          <section key={i} className="about__card">
            <h2 className="about__card-title">
              <span aria-hidden>{s.icon}</span> {s.title}
            </h2>
            <p className="about__card-body">{s.body}</p>
          </section>
        ))}
      </div>
      <p className="about__contact">
        <span aria-hidden>✉️</span> {c.contactPrompt}{" "}
        <b>{c.contactLabel}:</b>{" "}
        <a className="about__email" href={`mailto:${EMAIL}`}>
          {EMAIL}
        </a>
      </p>
      <p className="about__footer">
        {c.footer}
        {" — "}
        {c.sourcesTitle}:{" "}
        {c.sources.map((s, i) => ( // CHANGED: render source links
          <Fragment key={s.url}>
            {i > 0 && ", "}
            <a
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="about__source-link"
            >
              {s.label}
            </a>
          </Fragment>
        ))}
      </p>
    </div>
  );
}
