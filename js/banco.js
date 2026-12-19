/* Endereço do seu Supabase. Só estes dois dados ficam aqui, e o site, o login e o painel usam este arquivo.
   A chave pública pode aparecer no site: quem protege os dados é a tranca (RLS) do banco.sql.
   NUNCA cole aqui a chave secreta (secret ou service_role). */
window.BANCO = {
  url: "https://dffakriaswmkgoussznb.supabase.co",
  chave: "sb_publishable_SiwN-Zg5pmPqJLhyfXU7hQ_0_F0P9mn"
};

/* Só fica "pronto" quando os dois dados acima forem preenchidos com uma chave pública */
window.BANCO.pronto = /^https?:\/\/.+/.test(window.BANCO.url)
  && !/COLE-AQUI/.test(window.BANCO.chave)
  && !/^sb_secret_/.test(window.BANCO.chave)
  && !(() => { try { return JSON.parse(atob(window.BANCO.chave.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role"; } catch (e) { return false; } })();
