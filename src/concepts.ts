export const conceptTitles = ['Qué es un monomio', 'Coeficiente y parte literal', 'Grado de un monomio', 'Monomios semejantes'];
export const conceptLevels = ['Básico', 'Medio', 'Ampliación'];
export type Monomial = { numerator: number; denominator: number; powers: number[] };
export type ConceptField = { id: string; label: string; mode: 'number' | 'literal' | 'similar' | 'counterexample' | 'choice' | 'multi'; expected: string; options?: string[]; monomial?: Monomial; hint: string; explanation: string };
export type ConceptTask = { type: number; title: string; expression?: string; fields: ConceptField[] };
type Round = { index: number; slot: number; answers: string[]; streak: number[]; mastered: boolean };
export type ConceptProgress = { part: number; level: number; rounds: Round[][]; failures: number; correct: number; wrong: number; review: Round | null };
export type ConceptAction = {type:'concept-submit'; raw:string} | {type:'concept-next'} | {type:'concept-select';part:number;level:number} | {type:'concept-review'} | {type:'concept-release'};
export type ConceptHost = {seed:number;concepts?:ConceptProgress};
const freshRound = ():Round => ({index:0,slot:0,answers:[],streak:[],mastered:false});
export const initialConcepts = ():ConceptProgress => ({part:0,level:0,rounds:Array.from({length:4},()=>Array.from({length:3},freshRound)),failures:0,correct:0,wrong:0,review:null});
export const conceptState = (state:ConceptHost) => state.concepts ?? initialConcepts();
export const conceptRound = (state:ConceptProgress) => state.review ?? state.rounds[state.part][state.level];
const letters = ['a','b','c'];
export function literal(m:Monomial) {
  return m.powers.map((power,i)=>power ? letters[i]+(power===1?'':'^{'+power+'}') : '').join('') || '1';
}
export function monomialTex(m:Monomial) {
  const part = literal(m);
  const coefficient = m.denominator===1 ? String(m.numerator) : '\\frac{'+Math.abs(m.numerator)+'}{'+m.denominator+'}';
  const sign = m.numerator<0 && m.denominator!==1 ? '-' : '';
  if(part==='1')return sign+coefficient;
  if(m.denominator===1 && Math.abs(m.numerator)===1)return (m.numerator<0?'-':'')+part;
  return sign+coefficient+part;
}
const coefficient = (m:Monomial) => m.denominator===1?String(m.numerator):'\\frac{'+m.numerator+'}{'+m.denominator+'}';
const degree = (m:Monomial) => m.powers.reduce((sum,power)=>sum+power,0);
const samePowers = (a:Monomial,b:Monomial) => a.powers.every((power,i)=>power===b.powers[i]);

// Parse only a number times powers of a, b and c. No evaluation of user code.
export function parseConceptMonomial(raw:string):Monomial | null {
  let value=raw.replace(/\\(?:left|right)|\\[,;! ]|\s/g,'').replace(/−/g,'-').replace(/\\(?:cdot|times)|[·×*]/g,'');
  value=value.replace(/\\frac\{([+-]?\d+)\}\{([+-]?\d+)\}/g,'($1/$2)').replace(/\^\{(\d+)\}/g,'^$1');
  const leading=/^([+-]?)(?:\(([+-]?\d+)\/([+-]?\d+)\)|([0-9]+)(?:\/([0-9]+))?)?/.exec(value)!;
  let numerator=Number(leading[2]??leading[4]??1)*(leading[1]==='-'?-1:1);
  let denominator=Number(leading[3]??leading[5]??1);
  if(!denominator || !Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator))return null;
  if(denominator<0){numerator=-numerator;denominator=-denominator;}
  value=value.slice(leading[0].length);
  if(!value && leading[2]===undefined && leading[4]===undefined)return null;
  const powers=[0,0,0];
  while(value){
    const match=/^([abc])(?:\^(\d+))?/.exec(value);
    if(!match)return null;
    const power=Number(match[2]??1);
    if(!Number.isSafeInteger(power) || power>100)return null;
    powers[letters.indexOf(match[1])]+=power;
    value=value.slice(match[0].length);
  }
  if(!raw.trim())return null;
  return {numerator,denominator,powers};
}
export function fieldCorrect(field:ConceptField,raw:string) {
  if(field.mode==='choice')return raw===field.expected;
  if(field.mode==='multi'){
    try {const values=JSON.parse(raw);return Array.isArray(values)&&new Set(values).size===values.length&&[...values].sort().join('|')===JSON.parse(field.expected).sort().join('|');}catch{return false;}
  }
  const parsed=parseConceptMonomial(raw);
  if(!parsed)return false;
  if(field.mode==='similar')return parsed.numerator!==0 && samePowers(parsed,field.monomial!);
  if(field.mode==='counterexample')return parsed.numerator!==0 && degree(parsed)===degree(field.monomial!) && !samePowers(parsed,field.monomial!);
  const target=parseConceptMonomial(field.expected);
  return Boolean(target && samePowers(parsed,target) && parsed.numerator*target.denominator===target.numerator*parsed.denominator);
}
export function conceptAnswers(_task:ConceptTask,raw:string):Record<string,string> {
  try {const answer=JSON.parse(raw);return answer && typeof answer==='object' && !Array.isArray(answer)?answer:{};}catch{return {};}
}
export function conceptErrors(task:ConceptTask,raw:string) {
  const answers=conceptAnswers(task,raw);
  const failed=task.fields.filter(field=>typeof answers[field.id]!=='string'||!fieldCorrect(field,answers[field.id]));
  const similar=task.fields.filter(field=>field.mode==='similar');
  if(similar.length===2 && !failed.some(field=>field.mode==='similar')){
    const first=parseConceptMonomial(answers[similar[0].id])!;
    const second=parseConceptMonomial(answers[similar[1].id])!;
    const original=similar[0].monomial!;
    if(first.numerator*second.denominator===second.numerator*first.denominator || [first,second].some(m=>m.numerator*original.denominator===original.numerator*m.denominator))failed.push(...similar);
  }
  return failed;
}
export function conceptComplete(task:ConceptTask,raw:string) {
  const answers=conceptAnswers(task,raw);
  return task.fields.every(field=>typeof answers[field.id]==='string'&&answers[field.id].trim()!==''&&(field.mode!=='multi'||answers[field.id]!=='[]'));
}
function numeric(id:string,label:string,expected:string,hint:string,explanation:string):ConceptField {
  return {id,label,mode:'number',expected,hint,explanation};
}
function choice(id:string,label:string,options:string[],expected:string,hint:string,explanation:string):ConceptField {
  return {id,label,mode:'choice',options,expected,hint,explanation};
}
function shuffleOptions(field:ConceptField,n:number) {
  if(field.options){const offset=n%field.options.length;field.options=field.options.slice(offset).concat(field.options.slice(0,offset));}
  return field;
}
function readableMath(value:string) {
  return value.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g,'$1/$2').replace(/\^\{(\d+)\}/g,(_,power:string)=>[...power].map(digit=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(digit)]).join('')).replace(/\\cdot/g,'·').replace(/-/g,'−');
}
function coefficientField(m:Monomial):ConceptField {
  return numeric('coefficient','Coeficiente',coefficient(m),'Identifica el factor numérico completo, incluido su signo, aunque no esté escrito el 1.',
    'El coeficiente es '+coefficient(m)+', porque es el factor numérico con su signo.');
}
function literalField(m:Monomial):ConceptField {
  return {id:'literal',label:'Parte literal',mode:'literal',expected:literal(m),hint:'Incluye todas las variables con sus exponentes y separa el factor numérico.',explanation:'La parte literal es '+literal(m)+', formada por el producto de las variables con sus exponentes.'};
}
function degreeField(m:Monomial):ConceptField {
  return numeric('degree','Grado',String(degree(m)),'Suma los exponentes de todas las variables y recuerda el exponente que tienen las letras cuando no está escrito.',
    'El grado es '+m.powers.filter(power=>power>0).join(' + ')+(degree(m)?' = ':'')+degree(m)+(degree(m)?', porque se suman los exponentes de las variables.':', porque es una constante no nula.'));
}
function similarFields(m:Monomial):ConceptField[] {
  return [2,-3].map((number,i)=>({id:'similar'+i,label:'Monomio semejante '+(i+1),mode:'similar',monomial:m,
    expected:monomialTex({...m,numerator:number*m.denominator===m.numerator?number+1:number,denominator:1}),hint:'Conserva las variables y sus exponentes, eligiendo coeficientes distintos del original y entre sí.',explanation:'La parte literal debe ser '+literal(m)+', con coeficientes distintos del original y entre sí.'}));
}
export function conceptTask(host:ConceptHost):ConceptTask {
  const state=conceptState(host), round=conceptRound(state);
  const level=state.review?0:state.level;
  const n=(host.seed+round.index*37+state.part*101+level*503)>>>0;
  const p=2+n%5, q=2+Math.floor(n/5)%4;
  const a=2+Math.floor(n/20)%7;
  const m:Monomial={numerator:n%2?-a:a,denominator:level?2+n%5:1,powers:level?[p,1,q]:[p,0,0]};
  const slot=round.slot;
  let task:ConceptTask;
  if(state.part===0){
    if(slot===0){
      task={type:slot,title:level?'Selecciona la definición correcta de monomio.':'Completa la definición. Un monomio está formado por el ___ de un número y potencias de variables.',fields:[choice('definition','Respuesta',level?['Producto de un número y letras elevadas a exponentes naturales','Suma de un número y una letra','Cualquier expresión con números y letras']:['producto','cociente','resultado'],level?'Producto de un número y letras elevadas a exponentes naturales':'producto','Recuerda la operación que relaciona el coeficiente con la parte literal.','Un monomio es el producto de un número y letras elevadas a exponentes naturales.')]};
    }else if(slot===1){
      const options=[a+'a^{'+p+'}', 'a+'+a, '-'+a+'b',String(a)];
      task={type:slot,title:'Selecciona todos los monomios.',fields:[{id:'recognize',label:'Expresiones',mode:'multi',options,expected:JSON.stringify([options[0],options[2],options[3]]),hint:'Comprueba si cada expresión es un producto y recuerda que las constantes no nulas también son monomios.',explanation:'Son monomios '+[options[0],options[2],options[3]].join(', ')+', mientras que a+'+a+' es una suma.'}]};
    }else{
      const lettersUsed=level?'a, b, c':'a';
      task={type:slot,title:'Identifica las variables del monomio.',expression:monomialTex(m),fields:[choice('variables','Variables',level?['a, b, c','a, b','a, c']:['a',String(a),String(p)],lettersUsed,'Las variables son las letras, mientras que los números indican el coeficiente o los exponentes.','Las variables son '+lettersUsed+'.')]};
    }
    if(level===2 && slot===2){
      const target={...m,numerator:-a};
      task={type:slot,title:'Escribe el monomio con coeficiente '+coefficient(target)+' y parte literal indicada.',expression:literal(target),fields:[{id:'build',label:'Monomio',mode:'literal',expected:monomialTex(target),hint:'Escribe el producto del coeficiente indicado y la parte literal, conservando todos los exponentes.',explanation:'El monomio es '+monomialTex(target)+'.'}]};
    }
  }else if(state.part===1){
    task={type:slot,title:slot===0?'Identifica el coeficiente.':slot===1?'Identifica la parte literal.':'Completa los datos del monomio.',expression:monomialTex(m),fields:slot===0?[coefficientField(m)]:[literalField(m)]};
    if(level===1 && slot===0)task.fields.push(choice('definition','El coeficiente incluye',['Solo el valor absoluto del número','El número con su signo','Las letras y sus exponentes'],'El número con su signo','Revisa qué forma parte del factor numérico.','El coeficiente es el factor numérico con su signo.'));
    if(level===1 && slot===1)task.fields.push(choice('definition','La parte literal está formada por',['El producto de las variables con sus exponentes','El coeficiente y una variable','La suma de los exponentes'],'El producto de las variables con sus exponentes','Distingue la parte literal del grado y del coeficiente.','La parte literal es el producto de las variables con sus exponentes.'));
    if(slot===2 && level===0)task={type:slot,title:'Completa los coeficientes y el exponente que no se escriben.',expression:'a^{'+p+'},\\quad -b,\\quad '+a+'c',fields:[numeric('positive','Coeficiente de a elevado a '+p,'1','Piensa qué número multiplicado por una expresión la deja igual.','El coeficiente es 1, porque a^{'+p+'}=1\\cdot a^{'+p+'}.'),numeric('negative','Coeficiente de −b','-1','Ten en cuenta el signo del factor numérico implícito.','El coeficiente es −1, porque −b=(−1)\\cdot b.'),numeric('exponent','Exponente de c','1','Una letra sin exponente escrito tiene un exponente implícito.','El exponente de c es 1.')]};
    if(slot===2 && level>0)task.fields=[coefficientField(m),literalField(m),degreeField(m),...similarFields(m)];
    if(level===2 && slot===0)task={type:slot,title:'Reconstruye el monomio a partir de sus datos.',expression:literal(m),fields:[{id:'build',label:'Monomio de coeficiente '+coefficient(m),mode:'literal',expected:monomialTex(m),hint:'Escribe el producto del coeficiente y la parte literal, incluyendo el signo.',explanation:'El monomio es '+monomialTex(m)+'.'}]};
  }else if(state.part===2){
    if(level===2){
      const missing=2+n%5;
      task={type:slot,title:'El monomio tiene grado '+(missing+q+1)+'. Calcula n.',expression:'-'+a+'a^{'+q+'}b^{n}c',fields:[numeric('missing','Exponente n',String(missing),'El grado incluye los exponentes de las tres variables, también el de c aunque no esté escrito.','Los exponentes conocidos suman '+q+' + 1 = '+(q+1)+', por lo que n = '+(missing+q+1)+' − '+(q+1)+' = '+missing+'.')]};
      if(slot===0)task={type:slot,title:'El monomio tiene grado '+(missing+q)+'. Calcula n.',expression:a+'a^{n}b^{'+q+'}',fields:[numeric('missing','Exponente n',String(missing),'Resta del grado el exponente conocido.','El exponente n es '+(missing+q)+' − '+q+' = '+missing+'.')]};
      if(slot===2)task={type:slot,title:'Escribe un monomio de coeficiente −2, grado '+(p+q)+' y variables a y b, con exponente de a igual a '+p+'.',fields:[{id:'build',label:'Monomio',mode:'literal',expected:'-2a^{'+p+'}b^{'+q+'}',hint:'El coeficiente y el exponente de a ya están fijados, por lo que debes obtener el de b a partir del grado.',explanation:'El exponente de b es '+(p+q)+' − '+p+' = '+q+', y el monomio es -2a^{'+p+'}b^{'+q+'}.'}]};
    }else if(slot===0 && level===0){
      task={type:slot,title:'Completa la definición. El grado se obtiene sumando los ___ de las variables.',fields:[choice('definition','Respuesta',['coeficientes','exponentes','valores'],'exponentes','Distingue los números que acompañan a las letras del número que multiplica a la parte literal.','El grado es la suma de los exponentes de las variables.')]};
    }else{
      const value=slot===2 && !level?{...m,powers:n%2?[1,0,0]:[0,0,0]}:m;
      task={type:slot,title:'Indica el grado del monomio.',expression:monomialTex(value),fields:[degreeField(value)]};
    }
  }else{
    if(slot===0 && level===0){
      task={type:slot,title:'Completa la definición. Dos monomios son semejantes cuando tienen la misma ___.',fields:[choice('definition','Respuesta',['parte literal','cantidad de letras','señal del coeficiente'],'parte literal','Comprueba qué debe conservarse al cambiar el coeficiente de un monomio.','Dos monomios son semejantes cuando tienen la misma parte literal.')]};
    }else if(slot===0){
      task={type:slot,title:'¿Son semejantes los dos monomios?',expression:a+'a^{'+p+'}b,\\quad -'+a+'ab^{'+p+'}',fields:[choice('same','Respuesta',['Sí','No'],'No','Compara el exponente de cada variable, aunque el grado total coincida.','Las partes literales a^{'+p+'}b y ab^{'+p+'} son distintas, por lo que no son semejantes.')]};
    }else if(slot===1){
      const options=[monomialTex({...m,numerator:1,denominator:1}),monomialTex({...m,powers:[p+1,0,0]}),monomialTex({...m,numerator:-3,denominator:level?2:1}),monomialTex({...m,powers:[0,p,0]})];
      task={type:slot,title:'Selecciona todos los monomios semejantes al indicado.',expression:monomialTex(m),fields:[{id:'similar',label:'Opciones',mode:'multi',options,expected:JSON.stringify([options[0],options[2]]),hint:'Conserva todas las variables con sus exponentes, aunque cambie el coeficiente.',explanation:'Son semejantes '+options[0]+' y '+options[2]+', porque ambos tienen parte literal '+literal(m)+'.'}]};
    }else task={type:slot,title:'Escribe dos monomios diferentes entre sí y distintos del dado, pero semejantes a él.',expression:monomialTex(m),fields:similarFields(m)};
    if(level===2 && slot===0)task={type:slot,title:'¿Son semejantes los dos monomios?',expression:a+'a^{'+p+'}b,\\quad -'+a+'ba^{'+p+'}',fields:[choice('same','Respuesta',['Sí','No'],'Sí','Compara las variables y sus exponentes, teniendo en cuenta que el orden de los factores no cambia el producto.','Son semejantes, porque el orden de las variables no cambia la parte literal a^{'+p+'}b.')]};
    if(level===2 && slot===1)task={type:slot,title:'Escribe un monomio del mismo grado que el indicado, pero que no sea semejante a él.',expression:'3a^{'+p+'}',fields:[{id:'counterexample',label:'Monomio',mode:'counterexample',monomial:{numerator:3,denominator:1,powers:[p,0,0]},expected:'2a^{'+(p-1)+'}b',hint:'Conserva la suma de los exponentes, pero cambia la parte literal.',explanation:'Por ejemplo, 2a^{'+(p-1)+'}b tiene grado '+(p-1)+' + 1 = '+p+', pero su parte literal es distinta de a^{'+p+'}.'}]};
    if(level===2 && slot===2)task={type:slot,title:'Completa n para que los monomios sean semejantes.',expression:'3a^{n}b^{'+q+'},\\quad -5a^{'+p+'}b^{'+q+'}',fields:[numeric('missing','Exponente n',String(p),'Para ser semejantes deben coincidir los exponentes de cada variable.','El exponente n debe ser '+p+' para conservar la misma parte literal.')]};
  }
  task.title=readableMath(task.title);
  task.fields=task.fields.map(field=>shuffleOptions({...field,label:readableMath(field.label),hint:readableMath(field.hint),explanation:readableMath(field.explanation)},n));
  return task;
}
export function conceptFeedback(task:ConceptTask,raw:string,solution:boolean) {
  const failed=conceptErrors(task,raw);
  const correct=task.fields.filter(field=>!failed.includes(field)).map(field=>field.label+' está bien.');
  return [...correct,...failed.map(field=>solution?field.explanation:field.hint)].join(' ');
}
export function conceptTransition<T extends ConceptHost>(prev:T,action:ConceptAction):T {
  const next=structuredClone(prev);
  next.concepts=structuredClone(conceptState(prev));
  const s=next.concepts, round=conceptRound(s);
  if(action.type==='concept-select'){
    if(s.failures>=4 || s.review || (action.level>0&&!s.rounds[action.part][action.level-1].mastered))return prev;
    s.part=action.part;s.level=action.level;return next;
  }
  if(action.type==='concept-release'){
    if(s.failures<4)return prev;
    s.failures=0;s.review=null;round.answers=[];round.index++;return next;
  }
  if(action.type==='concept-review'){
    if(s.failures<4||s.review)return prev;
    s.review=freshRound();s.review.index=round.index+1;return next;
  }
  const task=conceptTask(next), last=round.answers.at(-1);
  const correct=last!==undefined && conceptErrors(task,last).length===0;
  const closed=correct||round.answers.length===2;
  if(action.type==='concept-submit'){
    if(closed || (s.failures>=4&&!s.review) || !conceptComplete(task,action.raw))return prev;
    round.answers.push(action.raw);
    const passed=conceptErrors(task,action.raw).length===0;
    if(passed){s.correct++;s.failures=s.review?s.failures:0;if(round.answers.length===1)round.streak.push(round.slot);}
    else {s.wrong++;round.streak=[];if(round.answers.length===2&&!s.review)s.failures++;}
    if(new Set(round.streak).size===3)round.mastered=true;
    return next;
  }
  if(!closed || (s.failures>=4&&!s.review))return prev;
  if(s.review&&round.mastered){s.review=null;s.failures=0;const target=s.rounds[s.part][s.level];target.answers=[];target.index++;return next;}
  round.answers=[];round.slot=(round.slot+1)%3;round.index++;
  if(round.streak.length>=3){round.streak=[];if(!s.review&&s.level===0)s.level=1;}
  return next;
}
