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
  const recuperando = volta.get("type") === "recovery";
  const sb = supabase.createClient(BANCO.url, BANCO.chave);

  const pedeNova = () => { $("#entrar").hidden = true; $("#esqueci").hidden = true; $("#nova").hidden = false; $("#titulo").textContent = "Criar nova senha"; };
  const explica = (erro) => {
    if (/invalid_credentials|invalid login/i.test(`${erro.code} ${erro.message}`)) return "E-mail ou senha incorretos";
    if (erro.code === "email_not_confirmed") return "Este e-mail ainda não foi confirmado no Supabase.";
    if (erro.status === 429) return "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.";
    return "Não consegui falar com o banco agora. Confira a internet e tente de novo.";
  };

  sb.auth.onAuthStateChange((evento) => { if (evento === "PASSWORD_RECOVERY") pedeNova(); });
  if (volta.get("error")) faixa("Este link de recuperação venceu ou já foi usado. Peça um novo.");
  sb.auth.getSession().then(({ data }) => {
    if (!data.session) return;
    if (recuperando) pedeNova(); else location.replace(PAINEL);
  }).catch(() => {});

  $("#entrar").addEventListener("submit", async (e) => {
    e.preventDefault(); faixa(""); trava(e.target, true);
    try {
      const { error } = await sb.auth.signInWithPassword({ email: e.target.email.value.trim(), password: e.target.senha.value });
      if (error) throw error;
      location.replace(PAINEL);
    } catch (erro) { faixa(explica(erro)); trava(e.target, false); }
  });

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
      location.replace(PAINEL);
    } catch (erro) {
      faixa(erro.code === "same_password" ? "A nova senha precisa ser diferente da antiga." : erro.code === "weak_password" ? "Esta senha é fraca. Misture letras, números e símbolos." : "Não consegui salvar a senha. Peça um novo link e tente de novo.");
      trava(e.target, false);
    }
  });
})();
