import Link from "next/link";
import {
  ArrowRight,
  Landmark,
  Route,
  Users,
  Workflow,
  Scale,
  CheckCircle2,
} from "lucide-react";
const roleNames = [
  "Financial Reporter",
  "Financial Controller",
  "Chief Financial Officer",
  "Auditor",
  "Risk & Compliance",
  "Technology & Data",
];
export default function Welcome() {
  return (
    <div className="welcome">
      <header className="welcome-header">
        <Link className="welcome-brand" href="/">
          <Landmark size={25} />
          <span>
            BankShift <em>AI</em>
          </span>
        </Link>
        <span>EUROPEAN BANKING TRANSFORMATION LAB</span>
        <Link href="/workbench">
          Advanced workbench <ArrowRight size={14} />
        </Link>
      </header>
      <main className="welcome-main">
        <div className="welcome-intro">
          <span className="eyebrow">
            BUILD THE FUTURE. CONTROL THE RISK. PROVE THE VALUE.
          </span>
          <h1>
            Understand the transformation.
            <br />
            <em>Then make it happen.</em>
          </h1>
          <p>
            How does a bank move from spreadsheets and manual handoffs to
            reliable, governed AI assistance? Follow the work, make decisions,
            and inspect what actually changes.
          </p>
          <div className="welcome-assurance">
            <span>
              <CheckCircle2 size={15} /> Real calculations and evidence
            </span>
            <span>
              <CheckCircle2 size={15} /> No credentials needed
            </span>
            <span>
              <CheckCircle2 size={15} /> Explicit simulation boundaries
            </span>
          </div>
        </div>
        <section className="journey-cards" aria-label="Choose your journey">
          <article className="journey-card featured">
            <div className="journey-card-top">
              <Route size={26} />
              <span className="badge green">
                START HERE · COMPLETE GUIDED PATH
              </span>
            </div>
            <h2>From Excel to AI</h2>
            <h3>End-to-End Banking Transformation</h3>
            <p>
              Experience the original close, prepare a manual worksheet,
              standardize the data, connect reporting, add grounded commentary,
              test controls, and obtain an independent simulated review.
            </p>
            <dl>
              <div>
                <dt>Your outcome</dt>
                <dd>
                  A reconciled report, an evidence chain, and an honest
                  before-and-after value comparison.
                </dd>
              </div>
              <div>
                <dt>How it works</dt>
                <dd>
                  12 connected steps. Your inputs and results persist. One clear
                  next action at each stage.
                </dd>
              </div>
            </dl>
            <Link className="button" href="/journey">
              Start the transformation journey <ArrowRight size={17} />
            </Link>
            <small>
              Fictional Meridian Bank · scripted offline AI · labeled simulated
              colleagues
            </small>
          </article>
          <article className="journey-card">
            <div className="journey-card-top">
              <Users size={26} />
              <span className="badge">ROLE WORKSPACES · GUIDANCE PARTIAL</span>
            </div>
            <h2>Professional experiences</h2>
            <h3>Explore your responsibility in the same bank</h3>
            <p>
              Reporters prepare; Controllers review; CFOs compare value; Risk
              challenges; Auditors inspect; Technology configures. Existing role
              workspaces share the same scenario and enforce different
              permissions.
            </p>
            <dl>
              <div>
                <dt>Your outcome</dt>
                <dd>
                  Role-specific reporting, review, technical or governance
                  evidence.
                </dd>
              </div>
              <div>
                <dt>Current scope</dt>
                <dd>
                  Working role tools; dedicated independently completable guided
                  missions are the next redesign phase.
                </dd>
              </div>
            </dl>
            <details>
              <summary>
                Choose a professional role <ArrowRight size={14} />
              </summary>
              <div className="welcome-role-links">
                {roleNames.map((role) => (
                  <Link
                    key={role}
                    href={`/workbench?role=${encodeURIComponent(role)}`}
                  >
                    {role}
                    <ArrowRight size={13} />
                  </Link>
                ))}
              </div>
            </details>
          </article>
          <article className="journey-card">
            <div className="journey-card-top">
              <Workflow size={26} />
              <span className="badge">EXISTING SANDBOX · LIMITED CATALOG</span>
            </div>
            <h2>AI controls & governance</h2>
            <h3>Test the trade-offs before changing the process</h3>
            <p>
              Inspect which risks a strategy detects, which it misses, and the
              modeled human review effort. Keep optional experiments separate
              from mandatory safety gates.
            </p>
            <dl>
              <div>
                <dt>Your outcome</dt>
                <dd>
                  Executed control comparisons, source evidence, and governance
                  observations.
                </dd>
              </div>
              <div>
                <dt>Current scope</dt>
                <dd>
                  Five fixed controls and four configurations. CFO comparisons
                  are available; arbitrary graph design and multi-control
                  proposals remain planned.
                </dd>
              </div>
            </dl>
            <Link
              className="button secondary"
              href="/workbench?role=Chief%20Financial%20Officer&workspace=Benchmark"
            >
              Explore control comparisons <ArrowRight size={16} />
            </Link>
          </article>
          <article className="journey-card">
            <div className="journey-card-top">
              <Scale size={26} />
              <span className="badge">EXISTING ACCOUNTING LAB</span>
            </div>
            <h2>IFRS 18 Transition Lab</h2>
            <h3>From a public annual report to an illustrative presentation</h3>
            <p>
              Inspect ING Bank N.V.’s 2025 source data, classification
              rationale, accounting judgements, controls, reconciliation and
              exportable transformation evidence.
            </p>
            <dl>
              <div>
                <dt>Your outcome</dt>
                <dd>
                  An illustrative transformation package with unresolved
                  information and judgements disclosed.
                </dd>
              </div>
              <div>
                <dt>Current scope</dt>
                <dd>
                  The existing engine and lab are preserved. A new fully
                  sequential accounting guide remains planned.
                </dd>
              </div>
            </dl>
            <Link
              className="button secondary"
              href="/workbench?workspace=IFRS%2018%20Transition%20Lab"
            >
              Open the IFRS 18 lab <ArrowRight size={16} />
            </Link>
            <small className="public-disclaimer">
              Public-report illustration only. Not an official ING report, ING
              accounting decision, or verified IFRS-compliant restatement.
            </small>
          </article>
        </section>
        <footer>
          <span>
            Meridian data is fictional and synthetic. ING public-report material
            is isolated in its accounting lab.
          </span>
          <span>Choose a journey. Follow the evidence.</span>
        </footer>
      </main>
    </div>
  );
}
