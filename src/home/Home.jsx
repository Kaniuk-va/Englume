import AnimatedFigure from './AnimatedFigure';
import Board from '../illustrations/board.svg?react';
import Bench from '../illustrations/bench.svg?react';
import Phone from '../illustrations/phone.svg?react';

export default function Home({ active }) {
    return (
        <main id="home" aria-label="About Englume" hidden={!active}>
            <Hero active={active} />
            <Benefits />
            <ChallengeFormats active={active} />
            <LearningTracks />
            <ReverseEngineering active={active} />
        </main>
    );
}

function Hero({ active }) {
    return (
        <section className="hero shell">
            <div className="intro">
                <div className="eyeline">
                    <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M1 14h5V6h6v12h6v-8h5" />
                    </svg>
                    Embedded C &amp; electronics
                </div>
                <h1>
                    Trace the fault.
                    <br />
                    <span>Prove the fix.</span>
                </h1>
                <p>
                    Practice embedded C and electronics in your browser. See what a circuit sends,
                    what the firmware reads and where the two disagree.
                </p>
                <div className="cta">
                    <a className="primary" href="#challenges">
                        <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M8 6 2 12l6 6M16 6l6 6-6 6M14 3l-4 18" />
                        </svg>
                        Browse challenges
                    </a>
                    <a href="#tracks">
                        <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="m2 7 10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5" />
                        </svg>
                        Explore tracks
                    </a>
                </div>
            </div>
            <AnimatedFigure id="board" controlId="motion" name="microcontroller" active={active}>
                <Board />
            </AnimatedFigure>
        </section>
    );
}

function Benefits() {
    return (
        <section className="perks band" aria-labelledby="perks-title">
            <div className="shell">
                <div className="k">Why Englume</div>
                <h2 id="perks-title">The circuit and the code, side by side.</h2>
                <div className="reasons">
                    <article>
                        <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M3 4h18v15H3ZM8 22h8M5 12h3l2-5 4 9 2-5h3" />
                        </svg>
                        <h3>A lab in your browser</h3>
                        <p>
                            The schematic, signal traces and tests are already set up. A browser is
                            enough to get started, even without a development board or an
                            oscilloscope.
                        </p>
                    </article>
                    <article>
                        <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M5 5h14v14H5ZM9 9h6v6H9ZM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3" />
                        </svg>
                        <h3>A visible link to the hardware</h3>
                        <p>
                            A timing change in C can turn a noisy voltage into one clean event.
                            Englume shows the raw signal and the firmware response on the same
                            timeline.
                        </p>
                    </article>
                    <article>
                        <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M3 6l2 2 4-5M3 16l2 2 4-5M13 6h8m-8 10h8" />
                        </svg>
                        <h3>More than one valid fix</h3>
                        <p>
                            Tests check how the device behaves. Different solutions can pass, and a
                            failed test shows exactly which input caused trouble.
                        </p>
                    </article>
                </div>
            </div>
        </section>
    );
}

function ChallengeFormats({ active }) {
    return (
        <section className="shell feature" id="formats" aria-labelledby="format-title">
            <div className="words">
                <div className="k">Challenges</div>
                <h2 id="format-title">
                    Engineering under <br />
                    constraints.
                </h2>
                <p>
                    Each challenge starts with a device, a brief and a measurable goal. The approach
                    is yours.
                </p>
                <dl className="formats-list">
                    <div>
                        <dt>Design</dt>
                        <dd>Build a circuit from a specification.</dd>
                    </div>
                    <div>
                        <dt>Debug</dt>
                        <dd>Trace a fault back to its source.</dd>
                    </div>
                    <div>
                        <dt>Fix</dt>
                        <dd>Repair a design and check it under load.</dd>
                    </div>
                    <div>
                        <dt>Research</dt>
                        <dd>Use measurements to explain a signal.</dd>
                    </div>
                </dl>
                <aside className="professional">
                    <h3>
                        <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                            <circle cx="12" cy="14" r="8.5" />
                            <path d="M9 2h6m-3 0v3M18 7l2-2m-8 9 3-4" />
                        </svg>
                        Professional mode
                    </h3>
                    <p>
                        A countdown and a fixed parts budget put engineering trade-offs to the test.
                        Is a faster component worth the extra cost?
                    </p>
                </aside>
                <a href="#challenges" className="primary">
                    Explore challenges
                    <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M4 12h16m-7-7 7 7-7 7" />
                    </svg>
                </a>
            </div>
            <AnimatedFigure id="bench" controlId="benchMotion" name="oscilloscope" active={active}>
                <Bench />
            </AnimatedFigure>
        </section>
    );
}

function LearningTracks() {
    return (
        <section className="band">
            <div className="shell feature swap">
                <div className="words">
                    <div className="k">Tracks</div>
                    <h2>
                        Learn how a <br />
                        device works.
                    </h2>
                    <p>
                        Each track is a step-by-step engineering course. Short lessons introduce a
                        concept, show where it appears in a device and build toward a hands-on
                        project.
                    </p>
                    <p>
                        In Embedded C, you’ll write firmware. In Electronics, you’ll explore
                        circuits and signals. The Combined Systems course connects both skills in a
                        working device.
                    </p>
                    <a className="primary" href="#tracks">
                        Explore tracks
                        <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M4 12h16m-7-7 7 7-7 7" />
                        </svg>
                    </a>
                </div>
                <div className="pathpic" aria-label="Learning paths">
                    <svg
                        aria-hidden="true"
                        className="wiring"
                        viewBox="0 0 420 280"
                        preserveAspectRatio="none"
                    >
                        <path
                            d="M24 140H74L152 62H211M74 140H211M74 140L152 218H211"
                            stroke="currentColor"
                            fill="none"
                            strokeWidth="2.5"
                        />
                        <circle cx="74" cy="140" r="6" fill="currentColor" />
                        <path
                            d="M10 153H74L152 231H200M10 127H74L152 49H200"
                            stroke="currentColor"
                            fill="none"
                            opacity=".35"
                            strokeWidth="1.5"
                        />
                    </svg>
                    <div className="hub">
                        <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M5 5h14v14H5ZM9 9h6v6H9ZM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3" />
                        </svg>
                    </div>
                    <div className="pathlist">
                        <a href="#tracks/electronics">
                            <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M1 12h4l2-6 3 12 4-12 3 12 2-6h4" />
                            </svg>
                            Electronics
                        </a>
                        <a href="#tracks/embedded">
                            <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M7 6l-6 6 6 6M17 6l6 6-6 6M14 3l-4 18" />
                            </svg>
                            Embedded C
                        </a>
                        <a href="#tracks/systems">
                            <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5" />
                            </svg>
                            Combined systems
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}

function ReverseEngineering({ active }) {
    return (
        <section className="shell feature last" aria-labelledby="reverse-title">
            <div className="words">
                <div className="k">Reverse engineering</div>
                <h2 id="reverse-title">
                    From device <br />
                    to diagram.
                </h2>
                <p>
                    Start with a working device and no schematic. Look inside, identify the
                    components and trace how power and signals move between them.
                </p>
                <p>
                    Reconstruct the circuit, then test your model against the original device. Can
                    it predict how the device will respond to a new input?
                </p>
            </div>
            <AnimatedFigure id="phone" controlId="phoneMotion" name="phone" active={active}>
                <Phone />
            </AnimatedFigure>
        </section>
    );
}
