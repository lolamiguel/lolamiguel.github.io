export function Formula({value}:{value:string}) {
  return <math-field read-only ref={el=>{if(el)(el as unknown as {value:string}).value=value;}}/>;
}
export default function ConceptTheory({part}:{part:number}) {
  return <article className="concept-theory lesson-card">
    {part===0&&<><h2>Qué es un monomio</h2>
      <p>Un <b>monomio</b> es una expresión algebraica formada por el producto de un número, llamado coeficiente, y una o varias letras, llamadas variables, elevadas a exponentes naturales.</p>
      <p>Por ejemplo, <Formula value={"5x^2"}/>, <Formula value={"-3ab^2"}/> y <Formula value={"\\frac25a^3b"}/> son monomios. El signo de multiplicación entre el número y las letras suele omitirse, de modo que <Formula value={"5x^2"}/> significa <Formula value={"5\\cdot x^2"}/>.</p>
      <p>El coeficiente de un monomio puede ser una fracción, como ocurre en <Formula value={"\\frac{x^2}{3}=\\frac13x^2"}/>, cuyo coeficiente es <Formula value={"\\frac13"}/>.</p>
      <p>En cambio, <Formula value={"x+3"}/> es una suma de dos monomios y <Formula value={"\\frac3x"}/> tiene la variable en el denominador, por lo que ninguna de estas expresiones es un monomio.</p>
      <p>Los números distintos de cero, como <Formula value={"7"}/> o <Formula value={"-4"}/>, también se consideran monomios de grado cero.</p>
    </>}
    {part===1&&<><h2>Coeficiente y parte literal</h2>
      <p>El <b>coeficiente</b> es el factor numérico del monomio, incluido su signo, mientras que la <b>parte literal</b> está formada por el producto de las variables, o letras, con sus exponentes.</p>
      <div className="concept-table"><table><thead><tr><th>Monomio</th><th>Coeficiente</th><th>Parte literal</th></tr></thead><tbody>
        {[["6x^4","6","x^4"],["-5a^2b","-5","a^2b"],["\\frac{a^2bc^4}{5}","\\frac15","a^2bc^4"],["-\\frac38a^4bc^5","-\\frac38","a^4bc^5"]].map(row=><tr key={row[0]}>{row.map((cell,i)=><td key={i}><Formula value={cell}/></td>)}</tr>)}
      </tbody></table></div>
      <p>En <Formula value={"x^3"}/> el coeficiente es 1, porque <Formula value={"x^3=1\\cdot x^3"}/>, mientras que en <Formula value={"-b"}/> es −1, porque <Formula value={"-b=(-1)\\cdot b"}/>.</p>
      <p>Cuando una variable aparece sin exponente escrito, su exponente es 1. Por ejemplo, <Formula value={"a^2b"}/> significa <Formula value={"a^2b^1"}/>.</p>
    </>}
    {part===2&&<><h2>Grado de un monomio</h2><p>El <b>grado de un monomio</b> es la suma de los exponentes de sus variables.</p>
      <ul><li>En <Formula value={"7x^4"}/> solo aparece una variable y su exponente es 4, por lo que el grado es 4.</li>
        <li>En <Formula value={"-3a^2b^3"}/>, el grado es <Formula value={"2+3=5"}/>.</li>
        <li>En <Formula value={"\\frac{a^2bc^4}{5}"}/>, la variable <Formula value={"b"}/> tiene exponente 1, por lo que el grado es <Formula value={"2+1+4=7"}/>.</li></ul>
    </>}
    {part===3&&<><h2>Monomios semejantes</h2><p>Dos monomios son <b>semejantes</b> cuando tienen la misma parte literal, es decir, las mismas variables elevadas a los mismos exponentes.</p>
      <p>Por ejemplo, <Formula value={"3a^2b"}/>, <Formula value={"-7a^2b"}/> y <Formula value={"\\frac12a^2b"}/> son semejantes, porque en todos su parte literal es <Formula value={"a^2b"}/>, aunque sus coeficientes sean diferentes.</p>
      <p>En cambio, <Formula value={"4a^2b"}/> y <Formula value={"4ab^2"}/> tienen ambos grado 3, pero sus partes literales son distintas y, por tanto, no son semejantes.</p>
      <p>Para escribir dos monomios semejantes a <Formula value={"-5a^2b"}/>, conservamos <Formula value={"a^2b"}/> y elegimos otros coeficientes, por ejemplo <Formula value={"3a^2b"}/> y <Formula value={"-2a^2b"}/>.</p>
    </>}
  </article>;
}
