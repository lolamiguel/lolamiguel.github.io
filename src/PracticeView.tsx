import { useCallback, useRef, useState } from 'react';
import './practice.css';
import type { MathfieldElement } from 'mathlive';
import { correction, errors, hint, names, prompt, skills, types, type Factor, type Skill } from './monomios';
import { blockCode, current, dueSkills, reviewTask, type Action, type Level, type Progress } from './practice';

type Props = { state: Progress; dispatch: (a: Action) => void; theory: () => void };
const levels = ['Básico', 'Medio'] as const;
function Correction({factors, issues}: {factors: Factor[]; issues: Skill[]}) {
  const [explanation, solution] = correction(factors, issues).split('El monomio solución es ');
  return <><p>{explanation.trim()}</p>{solution && <p><strong>El monomio solución es {solution}</strong></p>}</>;
}
function TeacherRelease({state,dispatch}: Pick<Props, 'state' | 'dispatch'>) {
  const [message,setMessage] = useState('');
  const code = blockCode(state);
  const path = 'desbloqueos/' + code + '.txt';
  const repo = 'lolamiguel/lolamiguel.github.io';
  async function check() {
    try {
      const response = await fetch('https://api.github.com/repos/' + repo + '/contents/' + path + '?ref=main',
        {cache:'no-store', headers:{Accept:'application/vnd.github.raw+json'}});
      if (response.status === 404) { setMessage('Este desbloqueo aún no tiene autorización.'); return; }
      if (!response.ok) throw new Error();
      if ((await response.text()).trim() === code) dispatch({type:'release',code});
      else setMessage('La autorización no coincide con este bloqueo.');
    } catch { setMessage('No se pudo consultar la autorización. Puedes volver a intentarlo.'); }
  }
  return <details className="understood"><summary>Desbloqueo por la profesora</summary>
    <p>Enseña a tu profesora este código: <b>{code}</b>. Después de que lo autorice, pulsa «Comprobar autorización».</p>
    <button onClick={check}>Comprobar autorización</button> <a href={'https://github.com/' + repo + '/new/main?filename=' + encodeURIComponent(path) + '&value=' + code}
      target="_blank" rel="noreferrer">Autorizar con la cuenta docente</a>
    <p role="status">{message}</p></details>;
}
function Exercise({state, dispatch, theory}: Props) {
  const {round, kind, factors} = current(state);
  const review = state.review;
  const fs = review ? reviewTask(state) : factors;
  const answers = review?.submissions ?? round.submissions;
  const last = answers.at(-1) ?? '';
  const issues = errors(fs, last);
  const success = Boolean(last) && !issues.length;
  const failed = !success && answers.length === 2;
  const closed = success || failed;
  const blocked = state.failures.length === 4 && !review;
  const field = useRef<MathfieldElement | null>(null);
  const initialAnswer = useRef(last);
  const attachField = useCallback((el: HTMLElement | null) => {
    field.current = el as MathfieldElement | null;
    if (field.current) field.current.value = initialAnswer.current;
  }, []);
  const [notice, setNotice] = useState('');
  const [expand, setExpand] = useState(false);
  const numeric = fs.every(([,d]) => !d);
  function submit() {
    if (!field.current || closed) return;
    const raw = field.current.getValue('latex');
    if (!raw.trim() || /\\placeholder|\^\{\s*\}/.test(raw)) {
      setNotice('Completa la respuesta antes de comprobarla. Sigues en el mismo intento.');
      return;
    }
    setNotice('');
    dispatch({type:'submit',raw});
  }
  const example: Factor[] = numeric ? [[-2,0],[3,0]] : issues.includes('degree')
    ? [[2,1],[1,3]] : issues.includes('sign') ? [[-2,1],[-3,2]] : [[2,0],[3,2]];
  return <section className="practice-card">
    <div className="section-kicker">{review ? 'REPASO PREVIO' : levels[state.level].toUpperCase() + ' · ' + kind}</div>
    <h2>{review ? skills[review.queue[0]] : names[kind]}</h2>
    {review && <p>Consigue tres aciertos seguidos al primer intento en este repaso. Llevas {review.step}.</p>}
    {!review && !closed && state.failures.length === 3 && <p className="blocked-card" role="status">Ya has agotado los dos intentos en tres ejercicios seguidos. Si agotas los dos en este cuarto ejercicio, pausaremos el apartado para repasar lo que te cuesta.</p>}
    <div className="exercise-area">
      <div className="question-top"><span>{numeric ? 'Calcula el producto.' : 'Escribe el producto como un solo monomio simplificado.'}</span>
        <span className="attempt-chip">{closed ? 'Ejercicio terminado' : 'Intento ' + (answers.length + 1) + ' de 2'}</span></div>
      <div className="prompt">{prompt(fs)}</div>
      {closed ? <p>Tu respuesta: <math-field read-only ref={el => {if (el) (el as MathfieldElement).value = last;}} /></p>
        : <><label className="answer-label" htmlFor="answer">Tu respuesta</label>
          <math-field id="answer" aria-label="Tu respuesta" ref={attachField}
            onKeyDown={event => { if (event.key === 'Enter' && !event.repeat) { event.preventDefault(); submit(); } }}
            onInput={() => setNotice('')} /></>}
      {notice && <p role="status">{notice}</p>}
      {last && <div role="status" className={'feedback ' + (success ? 'good' : 'bad')}><section>
        <b>{success ? (answers.length === 1 ? '¡Correcto al primer intento!' : '¡Bien corregido!') : failed ? 'Veamos la corrección' : 'Te queda un intento'}</b>
        {!success && <p>{hint(fs,last,issues)}</p>}
        {failed && <Correction factors={fs} issues={issues}/>}
        {success && !review && round.streak.length === 3 && <p>{state.level === 0 ? 'Has superado el básico. Puedes pasar al nivel medio.' : 'Has superado los tres tipos del nivel de examen, incluido el producto de tres factores.'}</p>}
      </section></div>}
      {failed && <div className="understood"><b>¿Has comprendido la corrección?</b>
        <div><button onClick={() => blocked ? dispatch({type:'review'}) : dispatch({type:'next'})}>{blocked ? 'Sí, empezar el repaso' : 'Sí, continuar'}</button>
          <button onClick={() => setExpand(true)}>Necesito otro ejemplo</button><button onClick={theory}>Consultar la teoría</button></div>
        {expand && <section><p><strong>{prompt(example)}</strong></p>{numeric ? <p>Dos grupos de tres dan seis y, como un factor negativo por uno positivo da un producto negativo, el resultado es −6.</p> : <Correction factors={example} issues={['degree']}/>}
          <p>También puedes comentar este paso con tu profesora en clase o por Teams.</p></section>}
      </div>}
      {blocked && <p className="blocked-card" role="status">El apartado está en pausa tras cuatro ejercicios seguidos con ambos intentos incorrectos. Tu repaso: {dueSkills(state).map(s => skills[s]).join(' → ')}. Al superarlo podrás continuar.</p>}
      {state.failures.length === 4 && <TeacherRelease state={state} dispatch={dispatch}/>}
      {!failed && <div className="exercise-actions"><button className="primary-button" onClick={success ? () => dispatch({type:'next'}) : submit}>{success ? (round.streak.length === 3 && !state.level && !review && !state.rounds[1].mastered ? 'Continuar al nivel medio' : 'Continuar') : 'Comprobar respuesta'} →</button></div>}
    </div>
  </section>;
}

export default function PracticeView(props: Props) {
  const {state,dispatch} = props;
  const {round,kind} = current(state);
  const r = state.review;
  const count = round.mastered ? 3 : round.streak.length;
  return <div className="practice-layout"><div>
    <Exercise {...props} key={r ? 'review-' + r.index : kind + '-' + round.index}/>
  </div><aside className="practice-aside">
    <div className="levels-card"><h3>Tu recorrido</h3><p>Tres aciertos consecutivos al primer intento, uno de cada tipo.</p>
      {levels.map((name,i) => <button key={name} className={'level-row ' + (state.level === i ? 'active' : '')}
        disabled={state.failures.length >= 4 || (i === 1 && !state.rounds[0].mastered)}
        onClick={() => dispatch({type:'level',level:i as Level})}><span><b>{name}</b><small>{state.rounds[i].mastered ? 'Superado · repasar' : i && !state.rounds[0].mastered ? 'Se abre al superar básico' : 'En curso'}</small></span></button>)}
      <div className="progress-meta"><span>{levels[state.level]} · {round.mastered ? 'superado' : 'racha actual'}</span><b>{count}/3</b></div>
      <progress aria-label="Progreso del nivel" value={count} max={3}/>
      <ul className="type-list">{types.slice(3*state.level,3*state.level+3).map(t => <li key={t}>{round.mastered || round.streak.includes(t) ? '✓' : '○'} {t} · {names[t]}</li>)}</ul>
    </div><div className="stats-card"><h3>Tu actividad en el apartado</h3>
      <p>Aciertos <b>{state.correct}</b></p><p>Intentos incorrectos <b>{state.wrong}</b></p><p>Ejercicios terminados <b>{state.finished}</b></p>
    </div></aside></div>;
}
