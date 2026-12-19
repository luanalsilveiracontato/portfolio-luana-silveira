/* Tela de login */
(() => {
  const $ = (s) => document.querySelector(s);
  const faixa = (texto, tipo = "erro") => { $("#faixa").textContent = texto; $("#faixa").className = "faixa-aviso " + tipo; $("#faixa").hidden = !texto; };
  const trava = (form, sim) => { form.querySelector("button").disabled = sim; };
  const PAINEL = "../admin/";

  if (!window.BANCO || !BANCO.pronto) {
    faixa("O painel ainda não foi ligado ao banco. Falta colocar a URL e a chave pública no arquivo js/banco.js.", "");
    trava($("#entrar"), true); $("#esqueci").hidden = true; return;
  }
  if (!window.supabase) { faixa("Não consegui carregar o sistema de login. Confira a internet e atualize a página."); trava($("#entrar"), true); return; }

  // Isto é lido antes de abrir o banco, porque ele limpa o endereço depois de usar
  const volta = new URLSearchParams(location.hash.slice(1));
  let recuperando = volta.get("type") === "recovery";
  const sb = supabase.createClient(BANCO.url, BANCO.chave);

  const mostra = (id, titulo) => {
    ["entrar", "nova", "codigo"].forEach((f) => { $("#" + f).hidden = f !== id; });
    $("#esqueci").hidden = id !== "entrar"; $("#titulo").textContent = titulo;
    const campo = $("#" + id).querySelector("input"); if (campo) campo.focus();
  };

  /* SEGUNDA ETAPA: depois da senha vem o código do aplicativo.
     Na primeira vez, mostra o QR code para ligar o aplicativo. */
  let fator = null, andando = false;
  async function segundaEtapa() {
    if (andando) return; andando = true;
    try {
      const { data: nivel, error: e1 } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
      if (e1) throw e1;
      if (nivel.currentLevel === "aal2") return recuperando ? mostra("nova", "Criar nova senha") : location.replace(PAINEL);
      const { data: lista, error: e2 } = await sb.auth.mfa.listFactors();
      if (e2) throw e2;
      const todos = lista.all.filter((f) => f.factor_type === "totp"), ligado = todos.find((f) => f.status === "verified");
      if (ligado) { fator = ligado.id; $("#ligar").hidden = true; return mostra("codigo", "Digite o código do aplicativo"); }
      if (recuperando) return mostra("nova", "Criar nova senha");
      for (const f of todos) await sb.auth.mfa.unenroll({ factorId: f.id }); // tentativas que ficaram pela metade
      const { data: novo, error: e3 } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "Celular", issuer: "Painel Luana Silveira" });
      if (e3) throw e3;
      fator = novo.id; $("#qr").src = novo.totp.qr_code; $("#chave").textContent = novo.totp.secret; $("#abre-app").href = novo.totp.uri;
      $("#ligar").hidden = false; mostra("codigo", "Proteja o seu painel");
    } finally { andando = false; }
  }
  const voltaInicio = async () => { await sb.auth.signOut({ scope: "local" }).catch(() => {}); recuperando = false; $("#codigo").reset(); trava($("#entrar"), false); mostra("entrar", "Entrar no painel"); };
  const explica = (erro) => {
    if (/invalid_credentials|invalid login/i.test(`${erro.code} ${erro.message}`)) return "E-mail ou senha incorretos";
    if (erro.code === "email_not_confirmed") return "Este e-mail ainda não foi confirmado no Supabase.";
    if (erro.status === 429) return "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.";
    return "Não consegui falar com o banco agora. Confira a internet e tente de novo.";
  };

  if (volta.get("error")) faixa("Este link de recuperação venceu ou já foi usado. Peça um novo.");
  sb.auth.getSession().then(({ data }) => {
    if (data.session) return segundaEtapa();
  }).catch(async (erro) => { if (erro.status === 401 || erro.status === 403 || erro.name === "AuthSessionMissingError") await voltaInicio(); else faixa(explica(erro)); });

  $("#entrar").addEventListener("submit", async (e) => {
    e.preventDefault(); faixa(""); trava(e.target, true);
    try {
      const { error } = await sb.auth.signInWithPassword({ email: e.target.email.value.trim(), password: e.target.senha.value });
      if (error) throw error;
      await segundaEtapa();
    } catch (erro) { faixa(explica(erro)); }
    trava(e.target, false);
  });

  $("#codigo").addEventListener("submit", async (e) => {
    e.preventDefault(); faixa("");
    const campo = e.target.numeros, code = campo.value.replace(/\D/g, "");
    if (code.length !== 6) { faixa("O código tem 6 números."); campo.focus(); return; }
    trava(e.target, true);
    try {
      const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: fator, code });
      if (error) throw error;
      campo.value = "";
      if (recuperando) mostra("nova", "Criar nova senha"); else location.replace(PAINEL);
    } catch (erro) {
      faixa(/mfa_verification_failed|mfa_challenge_expired|invalid totp/i.test(`${erro.code} ${erro.message}`) ? "Código incorreto ou vencido. Digite o que está aparecendo agora no aplicativo." : explica(erro));
      campo.value = ""; campo.focus();
    }
    trava(e.target, false);
  });
  $("#outra").addEventListener("click", () => { faixa(""); voltaInicio(); });

  $("#esqueci").addEventListener("click", async () => {
    const campo = $("#entrar").email;
    if (!campo.value.trim() || !campo.checkValidity()) { faixa("Escreva o seu e-mail no campo acima e clique de novo em Esqueci minha senha.", ""); campo.focus(); return; }
    $("#esqueci").disabled = true;
    try {
      const { error } = await sb.auth.resetPasswordForEmail(campo.value.trim(), { redirectTo: new URL("./", location.href).href.split("#")[0] });
      if (error) throw error;
      faixa("Se este e-mail tiver cadastro, o link para criar uma nova senha chega em alguns minutos. Olhe também o spam.", "ok");
    } catch (erro) { faixa(explica(erro)); }
    $("#esqueci").disabled = false;
  });

  $("#nova").addEventListener("submit", async (e) => {
    e.preventDefault(); faixa(""); trava(e.target, true);
    try {
      const { error } = await sb.auth.updateUser({ password: e.target.senha.value });
      if (error) throw error;
      recuperando = false; $("#nova").hidden = true;
      await segundaEtapa();
    } catch (erro) {
      faixa(erro.code === "same_password" ? "A nova senha precisa ser diferente da antiga." : erro.code === "weak_password" ? "Esta senha é fraca. Misture letras, números e símbolos." : "Não consegui salvar a senha. Peça um novo link e tente de novo.");
      trava(e.target, false);
    }
  });
})();
