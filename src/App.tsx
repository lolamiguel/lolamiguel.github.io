import { useState, useReducer, useEffect } from 'react';
import { key, loadProgress, transition } from './practice';
import PracticeView from './PracticeView';
import ConceptView from './ConceptView';

const sections = ['Lenguaje algebraico', 'Monomios y sus elementos', 'Suma y resta de monomios', 'Producto de monomios', 'Cociente de monomios', 'Polinomios: conceptos', 'Suma y resta de polinomios', 'Monomio por polinomio', 'Producto de polinomios'];

export default function App() {
  const [section, setSection] = useState(window.location.hash === '#monomios' ? 1 : 3);
  const [page, setPage] = useState<'teoria' | 'practica'>(() => window.location.hash === '#practica' ? 'practica' : 'teoria');
  const [showMobile, setShowMobile] = useState(false);
  const [progress, dispatch] = useReducer(transition, undefined, loadProgress);
  const [saved, setSaved] = useState(true);
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(progress)); setSaved(true); }
    catch { setSaved(false); }
  }, [progress]);
  return <div className="app-shell">
    <aside className={`sidebar ${showMobile ? 'open' : ''}`}>
      <div className="brand"><div className="brand-mark">∑</div><div><strong>ESPA</strong><small>MATEMÁTICAS</small></div><button className="mobile-close" onClick={() => setShowMobile(false)}>×</button></div>
      <div className="course-pill"><span>3.º ESO</span><span className="pill-dot" /> Curso piloto</div>
      <div className="side-label">TEMARIO PROVISIONAL</div>
      <nav>{sections.map((name, index) => <button key={name} onClick={() => { setSection(index); setShowMobile(false); setPage('teoria'); }} className={`nav-item ${section === index ? 'selected' : ''}`}><span className="nav-number">{String(index + 1).padStart(2, '0')}</span><span>{name}</span>{(index === 1 || index === 3) && <span className="tiny-check">●</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="teacher-note"><span>✦</span><p>El temario se ajustará al libro del departamento.</p></div><div className="profile"><div className="avatar">A</div><div><b>Alumno/a</b><small>Mi espacio de aprendizaje</small></div><span className="dots">···</span></div></div>
    </aside>
    {showMobile && <button className="scrim" onClick={() => setShowMobile(false)} aria-label="Cerrar menú" />}
    <main className="main">
      <header className="topbar"><button className="hamburger" onClick={() => setShowMobile(true)}>☰</button><div className="breadcrumbs">Matemáticas <span>/</span> Polinomios <span>/</span> <b>{sections[section]}</b></div><div className="top-right"><span className="save-indicator"><i /> {saved ? 'Progreso guardado en este dispositivo' : 'Progreso solo en esta sesión'}</span><div className="top-avatar">A</div></div></header>
      <div className="content">
        <div className="page-heading"><div><div className="overline">UNIDAD 1 <span>·</span> POLINOMIOS</div><h1>{sections[section]}</h1><p className="lede">{section === 1 ? 'Reconoce los monomios, identifica sus elementos y comprende sus propiedades.' : 'Aprende a multiplicar monomios paso a paso, comprendiendo cada regla.'}</p></div><div className="book-badge"><span>▤</span> Contenido provisional</div></div>
        {section !== 1 && <div className="tabs"><button className={page === 'teoria' ? 'active' : ''} onClick={() => setPage('teoria')}><span>◫</span> Teoría</button><button className={page === 'practica' ? 'active' : ''} onClick={() => setPage('practica')}><span>✳</span> Ejercicios </button></div>}
        {section === 1 ? <ConceptView state={progress} dispatch={dispatch}/> : section !== 3 ? <article className="lesson-card pending-card"><div className="section-kicker"><span>APARTADO PROVISIONAL</span><span className="read-time">Pendiente del libro</span></div><h2>{sections[section]}</h2><p className="body-copy">Este apartado forma parte del índice propuesto de Polinomios. Su explicación, ejemplos y ejercicios se completarán cuando revisemos el libro del departamento, para no inventar contenido curricular.</p><button className="primary-button" onClick={() => { setSection(3); setPage('teoria'); }}>Ver el apartado disponible: producto de monomios <span>→</span></button></article> : page === 'teoria' ? <div className="theory-layout">
          <section className="theory-main">
            <article className="lesson-card"><div className="section-kicker"><span>IDEA CLAVE</span><span className="read-time">3 min de lectura</span></div><h2>¿Cómo multiplicamos monomios?</h2><p className="body-copy">Un <b>monomio</b> es una expresión algebraica de un solo término. Para multiplicar dos monomios, seguimos dos pasos sencillos:</p>
              <div className="rule-steps"><div><span className="step-circle">1</span><div><b>Multiplica los coeficientes</b><p>Multiplica los números teniendo en cuenta sus signos.</p></div></div><div><span className="step-circle">2</span><div><b>Suma los exponentes de la misma letra</b><p>Si la letra es igual, sumamos los exponentes: xᵃ · xᵇ = xᵃ⁺ᵇ.</p></div></div></div>
              <div className="formula-banner"><span>REGLA GENERAL</span><strong>(a · x<sup>m</sup>) · (b · x<sup>n</sup>) = (a · b) · x<sup>m+n</sup></strong></div>
            </article>
            <article className="example-card"><div className="example-label"><span className="example-icon">✓</span><div><b>Ejemplo resuelto</b><small>Observa cada paso</small></div></div><div className="worked"><div className="work-problem">(−3x<sup>2</sup>) · (4x<sup>3</sup>)</div><div className="work-line"><span className="work-num">01</span><span>Multiplicamos los coeficientes: <b>(−3) · 4 = −12</b></span></div><div className="work-line"><span className="work-num">02</span><span>Sumamos los exponentes: <b>x<sup>2+3</sup> = x<sup>5</sup></b></span></div><div className="work-answer"><span>Resultado</span><b>−12x<sup>5</sup></b></div></div></article>
            <div className="theory-footer"><span>◈</span> Recuerda: el exponente indica cuántas veces se multiplica una base por sí misma.</div>
          </section>
          <aside className="lesson-aside"><div className="aside-card"><div className="aside-icon">✳</div><h3>¿Lista/o para practicar?</h3><p>Supera los tres tipos del básico al primer intento y de forma consecutiva para pasar al nivel medio.</p><button className="primary-button" onClick={() => setPage('practica')}>Empezar ejercicios <span>→</span></button><div className="aside-divider" /><div className="level-mini"><span className="mini-dot green" /> Básico <small>3 tipos</small></div><div className="level-mini"><span className="mini-dot gold" /> Medio <small>3 tipos</small></div></div><div className="source-note"><span>ⓘ</span><p>La secuencia y los ejemplos son provisionales hasta revisar el libro de texto.</p></div></aside>
        </div> : <PracticeView state={progress} dispatch={dispatch} theory={() => setPage('teoria')} />}
        <footer className="page-footer"><span>ESPA Matemáticas <i>·</i> Unidad de Polinomios</span><span>Versión piloto <i>·</i> El contenido se revisará con el libro</span></footer>
      </div>
    </main>
  </div>;
}

