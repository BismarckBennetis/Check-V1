(function tests(){
  const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),p=require('node:path');
  const {run,docs,fixed,lockManifest}=require('../scripts/prot-guard.cjs');
  const initial={acao:'Inicializar',tarefa:'T',escopo:'S',autorizacao:'Teste',proxima:'Teste',permissoes:'Implementar,Commit'};
  const base={tarefa:'T',escopo:'S'},gate={...base,acao:'Liberar',operacao:'Implementar',detalhes:'Teste'};
  const review={...base,acao:'Revisar',confirmo:'sim',detalhes:'Teste',proxima:'Teste'};
  const ck={...base,acao:'Checkpoint',progresso:'Teste',decisoes:'Teste',alteracoes:'Fixture',testes:'Teste',df3:'Indisponivel',bloqueios:'Nenhum',evidencias:'Fixture',proxima:'Teste'};
  function fixture(t){const r=fs.mkdtempSync(p.join(os.tmpdir(),'guard-test-'));t.after(()=>fs.rmSync(r,{recursive:true,force:true}));for(const f of new Set([...docs,...fixed])){const q=p.join(r,f);fs.mkdirSync(p.dirname(q),{recursive:true});fs.writeFileSync(q,'fixture '+f)}fs.writeFileSync(p.join(r,'docs/PROT-GUARD-01.lock.json'),JSON.stringify(lockManifest(r)));return r}
  function setup(t){const r=fixture(t);run(r,initial,1000);return r}
  function block(r,a,m,n=2000){assert.throws(()=>run(r,a,n),m);const d=p.join(r,'test-evidence/PROT-GUARD-01-controle');const f=fs.readdirSync(d).filter(x=>x.endsWith('.json')).sort().at(-1);assert.equal(JSON.parse(fs.readFileSync(p.join(d,f))).tipo,'BLOQUEADO')}
  test('01 inicializacao',t=>assert.equal(run(fixture(t),initial,1000).estado.status,'Ativa'));
  test('02 sem revisao',t=>block(setup(t),gate,/REVISAO_AUSENTE/));
  test('03 sem leitura',t=>block(setup(t),{...review,confirmo:'nao'},/CONSULTA/));
  test('04 liberacao',t=>{const r=setup(t);run(r,review,2000);assert.equal(run(r,gate,3000).permitido,true)});
  test('05 fila unica',t=>block(setup(t),{...gate,tarefa:'X'},/FILA_UNICA/));
  test('06 escopo',t=>block(setup(t),{...review,escopo:'X'},/ESCOPO/));
  test('07 publicacao',t=>{const r=setup(t);run(r,review,1500);block(r,{...gate,operacao:'Push'},/NAO_AUTORIZADA/)});
  test('08 commit sem autorizacao',t=>{const r=setup(t);run(r,review,1500);block(r,{...gate,operacao:'Commit'},/autorizacao/)});
  test('09 CPD sem impacto',t=>{const r=setup(t);run(r,review,1500);block(r,{...gate,operacao:'Commit',autorizacao:'Teste'},/impacto/)});
  test('10 documento mudou',t=>{const r=setup(t);run(r,review,1500);fs.appendFileSync(p.join(r,'docs/CHECKPOINT.md'),'x');block(r,gate,/DOCUMENTOS_ALTERADOS/)});
  test('11 nao regressao',t=>{const r=setup(t);fs.appendFileSync(p.join(r,'AGENTS.md'),'x');block(r,gate,/NAO_REGRESSAO/)});
  test('12 documento ausente',t=>{const r=setup(t);fs.unlinkSync(p.join(r,'docs/FUT-IA-01.md'));block(r,gate,/DOCUMENTO_AUSENTE/)});
  test('13 checkpoint vencido',t=>block(setup(t),review,/CHECKPOINT_VENCIDO/,301000));
  test('14 recuperar checkpoint',t=>{const r=setup(t);run(r,ck,302000);run(r,review,303000);assert.equal(run(r,gate,304000).permitido,true)});
  test('15 checkpoint incompleto',t=>{for(const k of ['progresso','decisoes','alteracoes','testes','bloqueios','evidencias','proxima'])block(setup(t),{...ck,[k]:''},new RegExp('CAMPO_AUSENTE: '+k))});
  test('15b DF3 descontinuado e historico preservado',t=>{const r=setup(t),f=p.join(r,'docs/DF3_METRICAS.csv'),before=fs.readFileSync(f),a={...ck};delete a.df3;run(r,a,2000);const record=JSON.parse(fs.readFileSync(p.join(r,'docs/CHECKPOINT.md'),'utf8').trim().split('\n').at(-1));assert.equal(Object.hasOwn(record,'df3'),false);assert.deepEqual(fs.readFileSync(f),before)});
  test('16 violacao invalida revisao',t=>{const r=setup(t);run(r,review,1500);run(r,{acao:'Violacao',detalhes:'Teste'},1600);block(r,gate,/REVISAO_AUSENTE/)});
  for(const mode of ['direto','semLiberacao','errada','vencida','alterado','valido','revisado','checkpoint']){
    test('encerrar '+mode,t=>{
      const r=fixture(t);
      run(r,{...initial,permissoes:'Homologar,Implementar'},1000);
      if(mode!=='direto')run(r,review,1100);
      if(!['direto','semLiberacao'].includes(mode))
        run(r,{...gate,operacao:mode==='errada'?'Implementar':'Homologar',autorizacao:'Teste'},1200);
      if(mode==='alterado')fs.appendFileSync(p.join(r,'docs/FUT-IA-01.md'),'x');
      if(mode==='revisado')run(r,review,1300);
      if(mode==='checkpoint')run(r,ck,1300);
      const a={...ck,acao:'Encerrar',autorizacao:'Teste'};
      if(mode==='valido'){
        run(r,a,1400);
        assert.equal(run(r,{acao:'Status'},1500).status,'Encerrada');
      }else{
        const file=p.join(r,'docs/CHECKPOINT.md'),before=fs.readFileSync(file,'utf8');
        block(r,a,mode==='vencida'?/CHECKPOINT_VENCIDO/:mode==='alterado'?/DOCUMENTOS_ALTERADOS/:/HOMOLOGACAO_AUSENTE/,mode==='vencida'?301000:1400);
        assert.equal(fs.readFileSync(file,'utf8'),before);
        assert.equal(run(r,{acao:'Status'},302000).status,'Ativa');
      }
    });
  }

})();
