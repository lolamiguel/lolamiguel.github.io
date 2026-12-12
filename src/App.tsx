import { useEffect, useMemo, useState, type FormEvent } from 'react';

type Level = 'basico' | 'medio' | 'avanzado';
type Exercise = { prompt: string; answer: string; hint: string; explain: string; diagnosis: string };
type Stats = { correct: number; wrong: number; mastery: number[]; fullFails: number; blocked: boolean; unlocked: number };
const sections = ['Lenguaje algebraico', 'Conceptos básicos', 'Suma y resta de monomios', 'Producto de monomios', 'Cociente de monomios', 'Polinomios: conceptos', 'Suma y resta de polinomios', 'Monomio por polinomio', 'Producto de polinomios'];
const levels: Level[] = ['basico', 'medio', 'avanzado'];
const levelNames: Record<Level, string> = { basico: 'Básico', medio: 'Medio', avanzado: 'Avanzado' };
const storageKey = 'espa-progress-v1';
const emptyStats = (): Stats => ({ correct: 0, wrong: 0, mastery: [0, 0, 0], fullFails: 0, blocked: false, unlocked: 0 });

function makeExercise(level: Level, index: number): Exercise {
  const i = index + 1;
  const a = [2, 3, 4, 5, 6][index];
  const b = [2, 3, 4, 5, 6][index];
  const m = [2, 3, 4, 5, 6][index];
  if (level === 'basico') return { prompt: `${m} · ${a}x^2`, answer: `${m * a}x^2`, hint: 'Multiplica los coeficientes numéricos. La parte literal permanece igual.', explain: `Multiplicamos ${m} por ${a} y conservamos x².`, diagnosis: 'Revisa la multiplicación de los coeficientes.' };
  if (level === 'medio') return { prompt: `${(index % 2 ? -1 : 1) * a}x^${i} · ${b}x^${6 - i}`, answer: `${(index % 2 ? -1 : 1) * a * b}x^6`, hint: 'Multiplica los coeficientes y suma los exponentes de la misma base.', explain: 'En un producto de potencias con la misma base, los exponentes se suman.', diagnosis: 'Comprueba el signo, el producto numérico y la suma de exponentes.' };
  const c = [-2, 3, -4, 5, -3][index]; const d = [3, -2, 2, -3, 4][index]; const p = i % 4 + 1; const q = i % 3 + 2;
  return { prompt: `(${c}x^${p}) · (${d}x^${q})`, answer: `${c * d}x^${p + q}`, hint: 'Atiende al signo del producto. Después suma los exponentes de x.', explain: `El producto de los coeficientes es ${c * d}; los exponentes ${p} y ${q} se suman.`, diagnosis: 'Revisa la regla de signos y la suma de los exponentes.' };
}
function canonicalMonomial(raw: string): string | null {
  const s = raw.toLowerCase().replace(/\\(?:cdot|times)/g, '').replace(/[×·*\s]/g, '').replace(/−/g, '-').replace(/\^\{(\d+)\}/g, '^$1').replace(/[{}]/g, '');
  const match = s.match(/^([+-]?\d*)x(?:\^(\d+))?$/);
  if (match) { const c = match[1]; const coefficient = c === '' || c === '+' ? 1 : c === '-' ? -1 : Number(c); return `${coefficient}|${Number(match[2] ?? 1)}`; }
  if (/^[+-]?\d+$/.test(s)) return `${Number(s)}|0`;
  return null;
}
const displayMath = (expression: string) => expression.replace(/x\^(\d+)/g, 'x<sup>$1</sup>');

export default function App() {
  const [section, setSection] = useState(3);
  const [page, setPage] = useState<'teoria' | 'practica'>('teoria');
  const [level, setLevel] = useState<Level>('basico');
  const [item, setItem] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [questionClosed, setQuestionClosed] = useState(false);
  const [draft, setDraft] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'good' | 'bad' | 'neutral'; text: string; extra?: string } | null>(null);
  const [understood, setUnderstood] = useState<boolean | null>(null);
  const [showMobile, setShowMobile] = useState(false);
  const [remedial, setRemedial] = useState(false);
  const [remedialAnswer, setRemedialAnswer] = useState('');
  const [stats, setStats] = useState<Stats>(() => { try { return { ...emptyStats(), ...JSON.parse(localStorage.getItem(storageKey) || '{}') }; } catch { return emptyStats(); } });
  const exercise = useMemo(() => makeExercise(level, item), [level, item]);
  const levelIndex = levels.indexOf(level);
  const mastery = stats.mastery[levelIndex] ?? 0;
  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(stats)); }, [stats]);

  function chooseLevel(next: Level) {
    if (levels.indexOf(next) > stats.unlocked || stats.blocked) return;
    setLevel(next); setItem(0); setAttempt(0); setDraft(''); setFeedback(null); setUnderstood(null);
  }
  function nextExercise() {
    if (item < 4) setItem(item + 1);
    else if (mastery >= 4 && levelIndex < 2) { setLevel(levels[levelIndex + 1]); setItem(0); }
    else if (mastery >= 4 && levelIndex === 2) setFeedback({ kind: 'good', text: '¡Has completado el itinerario de producto de monomios!' });
    else { setItem(0); setFeedback({ kind: 'neutral', text: 'Has terminado los cinco ejercicios. Repite el bloque para conseguir cuatro aciertos seguidos al primer intento.' }); }
    setAttempt(0); setQuestionClosed(false); setDraft(''); setUnderstood(null);
    if (item < 4 || mastery >= 4) setFeedback(null);
  }
  function checkAnswer() {
    if (stats.blocked || questionClosed || feedback?.kind === 'good') return;
    if (!draft.trim()) { setFeedback({ kind: 'neutral', text: 'Escribe una respuesta para continuar.' }); return; }
    const submitted = canonicalMonomial(draft);
    const correct = submitted !== null && submitted === canonicalMonomial(exercise.answer);
    if (correct) {
      setStats(previous => {
        const streak = [...previous.mastery];
        if (attempt === 0) streak[levelIndex] = Math.min((streak[levelIndex] ?? 0) + 1, 4);
        const unlocked = streak[levelIndex] >= 4 ? Math.max(previous.unlocked, Math.min(levelIndex + 1, 2)) : previous.unlocked;
        return { ...previous, correct: previous.correct + 1, fullFails: 0, mastery: streak, unlocked };
      });
      setFeedback({ kind: 'good', text: attempt === 0 ? '¡Correcto al primer intento!' : '¡Correcto! Puedes seguir practicando.' });
      return;
    }
    setStats(previous => { const streak = [...previous.mastery]; streak[levelIndex] = 0; return { ...previous, wrong: previous.wrong + 1, mastery: streak }; });
    if (attempt === 0) { setAttempt(1); setFeedback({ kind: 'bad', text: submitted === null ? 'Escribe un monomio con coeficiente y potencia de x.' : exercise.diagnosis, extra: exercise.hint }); }
    else {
      setQuestionClosed(true);
      const failures = stats.fullFails + 1;
      setStats(previous => ({ ...previous, fullFails: failures, blocked: failures >= 3 }));
      setFeedback({ kind: 'bad', text: `La respuesta correcta es ${exercise.answer}. ${exercise.explain}` });
      setUnderstood(null);
    }
  }
  function continueAfterCorrection() { setUnderstood(true); nextExercise(); }
  const canAdvance = feedback?.kind === 'good';

  return <div className="app-shell">
    <aside className={`sidebar ${showMobile ? 'open' : ''}`}>
      <div className="brand"><div className="brand-mark">∑</div><div><strong>ESPA</strong><small>MATEMÁTICAS</small></div><button className="mobile-close" onClick={() => setShowMobile(false)}>×</button></div>
      <div className="course-pill"><span>3.º ESO</span><span className="pill-dot" /> Curso piloto</div>
      <div className="side-label">TEMARIO PROVISIONAL</div>
      <nav>{sections.map((name, index) => <button key={name} onClick={() => { setSection(index); setShowMobile(false); setPage('teoria'); }} className={`nav-item ${section === index ? 'selected' : ''}`}><span className="nav-number">{String(index + 1).padStart(2, '0')}</span><span>{name}</span>{index === 3 && <span className="tiny-check">●</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="teacher-note"><span>✦</span><p>El temario se ajustará al libro del departamento.</p></div><div className="profile"><div className="avatar">A</div><div><b>Alumno/a</b><small>Mi espacio de aprendizaje</small></div><span className="dots">···</span></div></div>
    </aside>
    {showMobile && <button className="scrim" onClick={() => setShowMobile(false)} aria-label="Cerrar menú" />}
    <main className="main">
      <header className="topbar"><button className="hamburger" onClick={() => setShowMobile(true)}>☰</button><div className="breadcrumbs">Matemáticas <span>/</span> Polinomios <span>/</span> <b>{sections[section]}</b></div><div className="top-right"><span className="save-indicator"><i /> Progreso guardado en este dispositivo</span><div className="top-avatar">A</div></div></header>
      <div className="content">
        <div className="page-heading"><div><div className="overline">UNIDAD 1 <span>·</span> POLINOMIOS</div><h1>{sections[section]}</h1><p className="lede">Aprende a multiplicar monomios paso a paso, comprendiendo cada regla.</p></div><div className="book-badge"><span>▤</span> Contenido provisional</div></div>
        <div className="tabs"><button className={page === 'teoria' ? 'active' : ''} onClick={() => setPage('teoria')}><span>◫</span> Teoría</button><button className={page === 'practica' ? 'active' : ''} onClick={() => setPage('practica')}><span>✳</span> Ejercicios <span className="tab-count">15</span></button></div>
        {section !== 3 ? <article className="lesson-card pending-card"><div className="section-kicker"><span>APARTADO PROVISIONAL</span><span className="read-time">Pendiente del libro</span></div><h2>{sections[section]}</h2><p className="body-copy">Este apartado forma parte del índice propuesto de Polinomios. Su explicación, ejemplos y ejercicios se completarán cuando revisemos el libro del departamento, para no inventar contenido curricular.</p><button className="primary-button" onClick={() => { setSection(3); setPage('teoria'); }}>Ver el apartado disponible: producto de monomios <span>→</span></button></article> : page === 'teoria' ? <div className="theory-layout">
          <section className="theory-main">
            <article className="lesson-card"><div className="section-kicker"><span>IDEA CLAVE</span><span className="read-time">3 min de lectura</span></div><h2>¿Cómo multiplicamos monomios?</h2><p className="body-copy">Un <b>monomio</b> es una expresión algebraica de un solo término. Para multiplicar dos monomios, seguimos dos pasos sencillos:</p>
              <div className="rule-steps"><div><span className="step-circle">1</span><div><b>Multiplica los coeficientes</b><p>Multiplica los números teniendo en cuenta sus signos.</p></div></div><div><span className="step-circle">2</span><div><b>Suma los exponentes de la misma letra</b><p>Si la letra es igual, sumamos los exponentes: xᵃ · xᵇ = xᵃ⁺ᵇ.</p></div></div></div>
              <div className="formula-banner"><span>REGLA GENERAL</span><strong>(a · x<sup>m</sup>) · (b · x<sup>n</sup>) = (a · b) · x<sup>m+n</sup></strong></div>
            </article>
            <article className="example-card"><div className="example-label"><span className="example-icon">✓</span><div><b>Ejemplo resuelto</b><small>Observa cada paso</small></div></div><div className="worked"><div className="work-problem">(−3x<sup>2</sup>) · (4x<sup>3</sup>)</div><div className="work-line"><span className="work-num">01</span><span>Multiplicamos los coeficientes: <b>(−3) · 4 = −12</b></span></div><div className="work-line"><span className="work-num">02</span><span>Sumamos los exponentes: <b>x<sup>2+3</sup> = x<sup>5</sup></b></span></div><div className="work-answer"><span>Resultado</span><b>−12x<sup>5</sup></b></div></div></article>
            <div className="theory-footer"><span>◈</span> Recuerda: el exponente indica cuántas veces se multiplica una base por sí misma.</div>
          </section>
          <aside className="lesson-aside"><div className="aside-card"><div className="aside-icon">✳</div><h3>¿Lista/o para practicar?</h3><p>Empieza por el nivel básico. Necesitas 4 aciertos seguidos al primer intento para dominar cada nivel.</p><button className="primary-button" onClick={() => setPage('practica')}>Empezar ejercicios <span>→</span></button><div className="aside-divider" /><div className="level-mini"><span className="mini-dot green" /> Básico <small>5 ejercicios</small></div><div className="level-mini"><span className="mini-dot gold" /> Medio <small>5 ejercicios</small></div><div className="level-mini"><span className="mini-dot purple" /> Avanzado <small>5 ejercicios</small></div></div><div className="source-note"><span>ⓘ</span><p>La secuencia y los ejemplos son provisionales hasta revisar el libro de texto.</p></div></aside>
        </div> : <div className="practice-layout">
          <section className="practice-main"><div className="practice-card">
            <div className="practice-header"><div><div className="section-kicker"><span>PRÁCTICA GUIADA</span><span className="read-time">2 intentos por ejercicio</span></div><h2>{levelNames[level]} <small>· Producto de monomios</small></h2></div><div className={`level-chip ${level}`}>{levelNames[level]}</div></div>
            <div className="progress-meta"><span>Racha para dominar este nivel</span><b>{mastery} <small>/ 4 aciertos seguidos</small></b></div><div className="progress-track" role="progressbar" aria-label="Aciertos seguidos" aria-valuemin={0} aria-valuemax={4} aria-valuenow={mastery}><div style={{ width: `${mastery * 25}%` }} /></div>
            <div className="exercise-dots">{[0, 1, 2, 3, 4].map(number => <span className={`${number < item ? 'done' : ''} ${number === item ? 'current' : ''}`} key={number}>{number < item ? '✓' : number + 1}</span>)}</div>
            <div className="exercise-area"><div className="question-top"><span>EJERCICIO {item + 1} <i>/ 5</i></span><span className="attempt-chip">Intento {attempt + 1} de 2</span></div>
              <div className="prompt" dangerouslySetInnerHTML={{ __html: displayMath(exercise.prompt) }} />
              <label className="answer-label" htmlFor="answer-field">Tu respuesta</label><math-field id="answer-field" virtual-keyboard-mode="onfocus" smart-fence onInput={(event: FormEvent<HTMLElement>) => setDraft((event.currentTarget as HTMLElement & { getValue: (format: string) => string }).getValue('ascii-math'))} placeholder="Escribe tu respuesta aquí" aria-label="Respuesta algebraica" />
              <div className="math-note">Puedes escribir con el teclado o abrir el teclado matemático.</div>
              {feedback && <div className={`feedback ${feedback.kind}`} role="status" aria-live="polite"><div>{feedback.kind === 'good' ? '✓' : feedback.kind === 'bad' ? '↗' : '·'}</div><section><b>{feedback.text}</b>{feedback.extra && <p><span>PISTA</span> {feedback.extra}</p>}</section></div>}
              {understood === null && attempt === 1 && feedback?.kind === 'bad' && <div className="understood"><b>¿Has entendido la corrección?</b><div><button onClick={continueAfterCorrection}>Sí, continuar</button><button onClick={() => setUnderstood(false)}>Necesito repasarlo</button></div></div>}
              {understood === false && <div className="feedback neutral"><div>i</div><section><b>Vamos a repasarlo con calma.</b><p>Primero multiplica los números. Después, para una misma letra, suma los exponentes. Puedes volver a leer la teoría o pedir ayuda a tu profesora.</p><button className="text-button" onClick={() => { setPage('teoria'); setUnderstood(null); }}>Volver a la teoría →</button><button className="text-button" onClick={nextExercise}>Ya lo he repasado · Continuar →</button></section></div>}
              <div className="exercise-actions">{canAdvance ? <button className="primary-button" onClick={nextExercise}>Continuar <span>→</span></button> : understood === false ? null : <button className="primary-button" onClick={checkAnswer} disabled={stats.blocked || questionClosed}>Comprobar respuesta <span>→</span></button>}{attempt === 0 && <span>La pista aparece si la respuesta no es correcta.</span>}</div>
            </div>
          </div>
          {stats.blocked && <div className="blocked-card"><b>Repasemos antes de continuar</b><p>Has fallado tres ejercicios completos seguidos. Para desbloquear el tema, resuelve primero este repaso de coeficientes.</p>{!remedial ? <button onClick={() => setRemedial(true)}>Empezar repaso</button> : <div className="remedial-question"><span>3 · 4 = ?</span><input aria-label="Resultado del repaso" inputMode="numeric" value={remedialAnswer} onChange={event => setRemedialAnswer(event.target.value)} /><button onClick={() => { if (canonicalMonomial(remedialAnswer) === '12|0') { setStats(previous => ({ ...previous, blocked: false, fullFails: 0 })); setRemedial(false); setRemedialAnswer(''); setFeedback({ kind: 'good', text: 'Repaso superado. Ya puedes volver a practicar.' }); } else setFeedback({ kind: 'neutral', text: 'Multiplica 3 por 4 y vuelve a intentarlo.' }); }}>Comprobar repaso</button></div>}</div>}
          </section>
          <aside className="practice-aside"><div className="stats-card"><h3>Tu actividad</h3><div className="stat-row"><span className="stat-icon correct">✓</span><span>Aciertos</span><b>{stats.correct}</b></div><div className="stat-row"><span className="stat-icon wrong">×</span><span>Fallos</span><b>{stats.wrong}</b></div><div className="stat-total"><span>Ejercicios completados</span><b>{stats.correct + Math.floor(stats.wrong / 2)}</b></div></div>
            <div className="levels-card"><h3>Tu recorrido</h3><p>Cuatro aciertos seguidos desbloquean el siguiente nivel.</p>{levels.map((entry, index) => <button key={entry} className={`level-row ${entry === level ? 'active' : ''}`} disabled={index > stats.unlocked || stats.blocked} onClick={() => chooseLevel(entry)}><span className={`level-number ${entry}`}>{index < stats.unlocked ? '✓' : String(index + 1).padStart(2, '0')}</span><span><b>{levelNames[entry]}</b><small>{index > stats.unlocked ? 'Bloqueado' : index === levelIndex ? 'En curso' : 'Disponible'} · 5 ejercicios</small></span><span className="level-arrow">{index > stats.unlocked ? '⌑' : '›'}</span></button>)}</div>
            <div className="hint-policy"><span>✦</span><p><b>Aprende a tu ritmo</b><br />Las pistas ayudan a pensar; nunca muestran la respuesta.</p></div>
          </aside>
        </div>}
        <footer className="page-footer"><span>ESPA Matemáticas <i>·</i> Unidad de Polinomios</span><span>Versión piloto <i>·</i> El contenido se revisará con el libro</span></footer>
      </div>
    </main>
  </div>;
}

