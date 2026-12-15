import {useRef,useState} from 'react';
import type {MathfieldElement} from 'mathlive';
import {conceptState,conceptRound,conceptTask,conceptTitles,conceptLevels,conceptErrors,conceptAnswers,conceptComplete,conceptFeedback,type ConceptAction,type ConceptHost,type ConceptTask} from './concepts';
import ConceptTheory,{Formula} from './ConceptTheory';
import './concepts.css';

type Props={state:ConceptHost;dispatch:(action:ConceptAction)=>void;remote?:boolean};
function Exercise({task,answers,dispatch,theory,warning,blocked,review,remote}:{task:ConceptTask;answers:string[];dispatch:Props['dispatch'];theory:()=>void;warning:boolean;blocked:boolean;review:boolean;remote?:boolean}){
  const [values,setValues]=useState<Record<string,string>>(()=>answers.length?conceptAnswers(task,answers.at(-1)!):{});
  const [notice,setNotice]=useState('');
  const [understood,setUnderstood]=useState(false);
  const fields=useRef<Record<string,MathfieldElement|null>>({});
  const last=answers.at(-1);
  const correct=last!==undefined&&conceptErrors(task,last).length===0;
  const closed=correct||answers.length===2;
  function submit(){
    const raw=JSON.stringify({...values,...Object.fromEntries(Object.entries(fields.current).filter(([,el])=>el).map(([id,el])=>[id,el!.getValue('latex')]))});
    if(!conceptComplete(task,raw)){setNotice('Completa todas las respuestas antes de comprobarlas. Sigues en el mismo intento.');return;}
    setValues(JSON.parse(raw));setNotice('');dispatch({type:'concept-submit',raw});
  }
  return <article className="concept-exercise lesson-card">
    {warning&&!closed&&<p className="concept-warning">Has agotado los dos intentos en tres ejercicios seguidos. Si vuelve a ocurrir en este cuarto ejercicio, pausaremos la práctica para repasar.</p>}
    <p className="concept-attempt">{review?'Repaso previo · ':''}{closed?'Ejercicio terminado':'Intento '+(answers.length+1)+' de 2'}</p>
    <h3>{task.title}</h3>{task.expression&&<div className="concept-expression"><Formula value={task.expression}/></div>}
    <form onSubmit={event=>{event.preventDefault();submit();}}><fieldset disabled={closed||blocked}>
      {task.fields.map(field=><div className="concept-field" key={field.id}>
        {field.mode==='choice'||field.mode==='multi'?<fieldset><legend>{field.label}{field.mode==='multi'?' · Selecciona todas las opciones correctas':''}</legend>{field.options?.map(option=>{
          const chosen:string[]=field.mode==='multi'?JSON.parse(values[field.id]??'[]'):[];
          return <label className="concept-option" key={option}><input type={field.mode==='multi'?'checkbox':'radio'} name={field.id} checked={field.mode==='multi'?chosen.includes(option):values[field.id]===option} onChange={()=>setValues({...values,[field.id]:field.mode==='multi'?JSON.stringify(chosen.includes(option)?chosen.filter(item=>item!==option):[...chosen,option]):option})}/>{/[{}^\\]/.test(option)?<Formula value={option}/>:<span>{option}</span>}</label>;
        })}</fieldset>:<><label htmlFor={'concept-'+field.id}>{field.label}</label><math-field id={'concept-'+field.id} aria-label={field.label} read-only={closed?true:undefined} ref={el=>{fields.current[field.id]=el as MathfieldElement|null;if(el&&closed)(el as MathfieldElement).value=values[field.id]??'';}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();submit();}}}/></>}
      </div>)}
      {!closed&&<button className="primary-button" type="submit">Comprobar respuestas</button>}
    </fieldset></form>
    {notice&&<p role="status">{notice}</p>}
    {last!==undefined&&<section role="status" className={correct?'concept-feedback correct':'concept-feedback wrong'}>
      <b>{correct?(answers.length===1?'¡Correcto al primer intento!':'¡Bien corregido!'):closed?'Veamos la corrección':'Te queda un intento'}</b>
      {!correct&&<p>{conceptFeedback(task,last,closed)}</p>}
      {!correct&&closed&&<div className="concept-solutions">{task.fields.map(field=><p key={field.id}><strong>{field.label}</strong>{field.mode==='choice'?<span> {field.expected}</span>:field.mode==='multi'?JSON.parse(field.expected).map((value:string)=><Formula key={value} value={value}/>):<Formula value={field.expected}/>}</p>)}</div>}
    </section>}
    {closed&&!correct&&<section><p>¿Has comprendido la corrección?</p><div className="concept-actions"><button onClick={()=>blocked?dispatch({type:'concept-review'}):dispatch({type:'concept-next'})}>{blocked?'Sí, empezar el repaso':'Sí, continuar'}</button><button onClick={()=>setUnderstood(true)}>Necesito revisar la explicación</button><button onClick={theory}>Consultar la teoría</button></div>{understood&&<p>Consulta la teoría básica de este subapartado y sus ejemplos resueltos, y compara sus datos con los del ejercicio corregido antes de continuar.</p>}</section>}
    {correct&&<button className="primary-button" onClick={()=>dispatch({type:'concept-next'})}>Continuar</button>}
    {blocked&&<div className="concept-warning"><p>La práctica está en pausa tras cuatro ejercicios seguidos con ambos intentos incorrectos. Repasa los conceptos básicos de este subapartado y consigue tres aciertos consecutivos al primer intento para volver a intentarlo.</p>{remote&&<p>Tu profesora también puede desbloquearlo desde su panel. Después pulsa «Actualizar progreso».</p>}</div>}
  </article>;
}
export default function ConceptView({state,dispatch,remote}:Props){
  const s=conceptState(state),round=conceptRound(s),task=conceptTask(state);
  const [page,setPage]=useState<'theory'|'practice'>('theory');
  const [readingPart,setReadingPart]=useState(s.part);
  const part=page==='theory'?readingPart:s.part;
  function select(index:number){setReadingPart(index);if(!s.review&&s.failures<4)dispatch({type:'concept-select',part:index,level:0});setPage('theory');}
  return <section className="concept-area"><nav className="concept-subsections" aria-label="Subapartados de monomios">{conceptTitles.map((title,index)=><button className={part===index?'active':''} key={title} onClick={()=>select(index)}><b>2.{index+1}. {title}</b><small>{s.rounds[index][1].mastered?'Básico y medio superados':s.rounds[index][0].mastered?'Básico superado':'Por trabajar'}</small></button>)}</nav>
    <div className="tabs" role="tablist" aria-label="Contenido del subapartado"><button role="tab" aria-selected={page==='theory'} className={page==='theory'?'active':''} onClick={()=>{setReadingPart(s.part);setPage('theory');}}>Teoría básica</button><button role="tab" aria-selected={page==='practice'} className={page==='practice'?'active':''} onClick={()=>setPage('practice')}>Ejercicios</button></div>
    {page==='theory'&&<><ConceptTheory part={part}/><button className="primary-button" onClick={()=>setPage('practice')}>Practicar este subapartado</button></>}
    <div hidden={page!=='practice'}><div className="concept-layout"><div><div className="concept-actions">{conceptLevels.map((label,level)=><button key={label} disabled={Boolean(s.review)||s.failures>=4||(level>0&&!s.rounds[s.part][level-1].mastered)} aria-pressed={s.level===level} onClick={()=>dispatch({type:'concept-select',part:s.part,level})}>{label}{level===2?' · voluntario':''}</button>)}</div>
      <p>{s.review?'Repaso de conceptos básicos':conceptLevels[s.level]+' · '+conceptTitles[s.part]}</p>
      <Exercise key={[s.part,s.level,Boolean(s.review),round.index,round.slot].join('-')} task={task} answers={round.answers} dispatch={dispatch} theory={()=>{setReadingPart(s.part);setPage('theory');}} warning={s.failures===3} blocked={s.failures>=4&&!s.review} review={Boolean(s.review)} remote={remote}/>
    </div><aside className="concept-progress"><h3>Tu progreso</h3><p>Tres aciertos consecutivos al primer intento, uno de cada tipo.</p><progress aria-label="Progreso del nivel de conceptos" max={3} value={round.mastered?3:round.streak.length}/><p>{round.mastered?'Nivel superado':round.streak.length+' de 3'}</p><p>{s.correct} respuestas correctas</p><p>{s.wrong} intentos incorrectos</p>{round.mastered&&!s.review&&s.level===1&&<p>Has superado el básico y el medio de este subapartado. Puedes continuar con el siguiente o practicar ampliación.</p>}</aside></div></div>
  </section>;
}
