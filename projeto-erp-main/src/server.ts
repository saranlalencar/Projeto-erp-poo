import 'dotenv/config';
import app from './app';
import { supabaseAdmin } from './config/supabase';

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, async () => {
  console.log(`Servidor rodando na porta ${PORT}`);

  // Valida conexão com Supabase logo na inicialização
  try {
    const { error } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1 });
    if (error) {
      console.error('⚠️  SUPABASE: conexão falhou —', error.message);
      console.error('   Verifique SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env');
    } else {
      console.log('✓  Supabase Admin conectado com sucesso');
    }
  } catch (e) {
    console.error('⚠️  SUPABASE: erro inesperado na inicialização —', e);
  }
});
