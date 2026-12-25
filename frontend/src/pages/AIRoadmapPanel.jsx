
import { useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../services/api';
import { useGapWise } from '../context/useGapWise';
import { useAuth } from '../context/useAuth';
import './AIRoadmapPanel.css';

export default function AIRoadmapPanel({ hasGaps }) {
  const { candidateProfile, jobProfile } = useGapWise();
  const { status, isAuthenticated, refreshUser } = useAuth();

  const [consented, setConsented] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [items, setItems] = useState(null);
  const [rateLimited, setRateLimited] = useState(false);

  if (!hasGaps) return null;

  async function personalize() {
    if (
      !consented ||
      !isAuthenticated ||
      busy ||
      rateLimited
    ) return;

    setBusy(true);
    setError('');
    setItems(null);

    try {
      const { data } = await API.post('/ai/roadmap', {
        candidateProfile,
        jobProfile,
        aiDataConsent: true,
      });

      if (!Array.isArray(data?.recommendations)) {
        throw new Error('Invalid AI response.');
      }

      setItems(data.recommendations);
    } catch (err) {
      if (err.response?.status === 429) {
        setRateLimited(true);
        setError(
          'You have reached the limit of 3 AI requests within one hour. Please try again after the limit resets.'
        );
      } else {
        setError(
          err.response?.data?.message ||
          'AI unavailable. Your original roadmap remains above.'
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="gw-ai-panel" aria-labelledby="gw-ai-heading">
      <div className="gw-ai-panel-title">
        <span className="gw-ai-sparkle" aria-hidden="true">✧</span>
        <div>
          <span className="gw-ai-kicker">
            OPTIONAL AI PERSONALIZATION
          </span>
          <h3 id="gw-ai-heading">Personalize your next steps</h3>
        </div>
      </div>

      <p>
        Get practical implementation suggestions based on your assessed
        skill gaps and relevant project experience.
      </p>

      {status === 'loading' && (
        <div className="gw-ai-notice" role="status">
          Checking your login session...
        </div>
      )}

      {status === 'error' && (
        <div className="gw-ai-notice" role="alert">
          <strong>Unable to verify your session.</strong>
          <p>
            Please check your connection and try again.
          </p>
          <button
            type="button"
            onClick={() => refreshUser().catch(() => {})}
          >
            Retry session check
          </button>
        </div>
      )}

      {status === 'guest' && (
        <div className="gw-ai-notice">
          <strong>Login required</strong>
          <p>
            Sign in to use AI-powered roadmap personalization.
            Your original skill-gap analysis and deterministic roadmap
            remain available without login.
          </p>
          <Link to="/login">Log in to continue</Link>
        </div>
      )}

      {isAuthenticated && (
        <>
          <div className="gw-ai-notice" role="note">
            <strong>Before you opt in</strong>
            <p>
              Your assessment profile is sent to the GapWise backend
              for reassessment. GapWise then sends selected skill gaps
              and limited, relevant project evidence to Google's Gemini
              API to generate suggestions. Your complete resume and
              contact details are not intentionally included in that
              Gemini request.
            </p>
            <p>
              Text is filtered to reduce personal information, but
              filtering may not catch everything. Do not proceed if
              your project descriptions contain sensitive information.
              Google's handling of submitted content is subject to
              its applicable terms and data policies.
            </p>
          </div>

          <label className="gw-ai-confirm">
            <input
              type="checkbox"
              checked={consented}
              onChange={(e) => setConsented(e.target.checked)}
            />
            <span>
              I understand what information is sent to Google Gemini
              and explicitly consent to this AI request.
            </span>
          </label>

          <button
            className="gw-ai-button"
            type="button"
            disabled={
              !consented ||
              busy ||
              rateLimited ||
              !candidateProfile ||
              !jobProfile
            }
            onClick={personalize}
          >
            {busy
              ? 'Generating suggestions...'
              : rateLimited
                ? 'AI request limit reached'
                : '✧ Personalize roadmap'}
          </button>
        </>
      )}

      {error && (
        <p className="gw-ai-error" role="alert">
          {error} The deterministic plan above is unchanged.
        </p>
      )}

      {items && (
        <div className="gw-ai-results" aria-live="polite">
          <h4>AI-generated suggestions — review before use</h4>

          {items.length ? (
            items.map((item, i) => (
              <article key={`${item.skill}-${i}`}>
                <strong>{item.skill}</strong>

                {item.project ? (
                  <div className="gw-ai-project">
                    <span>Suggested project extension:</span>
                    {' '}
                    <b>{item.project.title}</b>
                    <p>
                      Based on resume evidence:{' '}
                      “{item.project.evidence?.[0]}”
                    </p>
                  </div>
                ) : (
                  <div className="gw-ai-project gw-ai-project-generic">
                    No relevant project evidence selected — suggested
                    standalone exercise.
                  </div>
                )}

                <ul>
                  {item.steps.map((step, j) => (
                    <li key={j}>{step}</li>
                  ))}
                </ul>

                <p>
                  <b>Deliverable:</b> {item.deliverable}
                </p>
              </article>
            ))
          ) : (
            <p>No gaps require additional actions.</p>
          )}
        </div>
      )}
    </section>
  );
}
