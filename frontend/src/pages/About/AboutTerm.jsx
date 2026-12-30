import { Breadcrumb } from 'antd';
import { Trans, useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import './AboutTerm.css';

const TOPICS = {
  songs: {
    label: '歌曲',
    sections: [
      { paragraphs: ['introduction', 'exclusions', 'submissions', 'coverage'] },
      { title: 'statsTitle', paragraphs: ['stats', 'funnel', 'lists', 'creators'] },
    ],
  },
  creators: {
    label: '创作者',
    sections: [
      { paragraphs: ['introduction', 'definition', 'participation', 'subjects', 'coverage'] },
      { title: 'statsTitle', paragraphs: ['stats', 'rule', 'lists', 'scope'] },
    ],
  },
};

export default function AboutTerm({ topic }) {
  const { t } = useTranslation();
  const { label, sections } = TOPICS[topic];
  const links = {
    vocal: <Link className="ds-link" to="/about/virtual-singers" />,
    song: <Link className="ds-link" to="/about/songs" />,
    creator: <Link className="ds-link" to="/about/creators" />,
    videos: <Link className="ds-link" to="/videos" />,
    producers: <Link className="ds-link" to="/producers" />,
  };

  return <main className="about-term-page">
    <Breadcrumb className="about-term-breadcrumb" items={[
      { title: <Link className="ds-link" to="/about">{t('关于冰数据')}</Link> },
      { title: t(label) },
    ]} />
    <article>
      <h1>{t(label)}</h1>
      {sections.map((section, index) => (
        <section className="about-term-section" key={section.title ?? index} aria-labelledby={section.title ? `about-${topic}-${section.title}` : undefined}>
          {section.title ? <h2 id={`about-${topic}-${section.title}`}>{t(`about.${topic}.${section.title}`)}</h2> : null}
          <div className="about-term-prose">
            {section.paragraphs.map(paragraph => <p key={paragraph}>
              <Trans i18nKey={`about.${topic}.${paragraph}`} components={links} />
            </p>)}
          </div>
        </section>
      ))}
    </article>
    <footer className="about-term-footer"><Link className="ds-link" to="/about">{t('about.backToAbout')}</Link></footer>
  </main>;
}
