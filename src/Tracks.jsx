import Embedded from './illustrations/embedded.svg?react';
import Electronics from './illustrations/electronics.svg?react';
import Systems from './illustrations/systems.svg?react';

const courses = [
    { slug: 'embedded', title: 'Embedded C', cover: Embedded, start: '#0a309b', end: '#327eff' },
    {
        slug: 'electronics',
        title: 'Electronics',
        cover: Electronics,
        start: '#004d58',
        end: '#0da98b',
    },
    {
        slug: 'systems',
        title: 'Combined systems',
        cover: Systems,
        start: '#432496',
        end: '#9163ff',
    },
];

export default function Tracks({ selected }) {
    return (
        <main id="tracks" className="browse shell">
            <div className="browse-head">
                <div>
                    <h1>Tracks</h1>
                    <p>Three courses on firmware, electronics and how they work together.</p>
                </div>
            </div>
            <div className="course-grid">
                {courses.map(({ slug, title, cover: Cover, start, end }, index) => (
                    <article
                        key={slug}
                        id={'course-' + slug}
                        className={slug === selected ? 'course-card selected' : 'course-card'}
                        style={{ '--a': start, '--b': end }}
                    >
                        <div className="course-cover">
                            <div className="course-index">
                                COURSE &nbsp;{String(index + 1).padStart(2, '0')}
                            </div>
                            <h2>{title}</h2>
                            <Cover />
                        </div>
                        <p className="course-status">
                            <svg className="line" aria-hidden="true" viewBox="0 0 24 24">
                                <circle cx="12" cy="12" r="9" />
                                <path d="M12 7v5l3 2" />
                            </svg>
                            Coming soon
                        </p>
                    </article>
                ))}
            </div>
        </main>
    );
}
