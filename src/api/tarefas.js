
import { buscarJwt } from '../auth';

const DATA_API_URL = process.env.EXPO_PUBLIC_NEON_DATA_API_URL;

async function requisicaoTarefas(path, { method = 'GET', body } = {}) {
  if (!DATA_API_URL) {
    throw new Error('Variável EXPO_PUBLIC_NEON_DATA_API_URL não encontrada.');
  }

  const jwt = await buscarJwt();

  const resposta = await fetch(`${DATA_API_URL}/tarefas${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${jwt}`,
      Prefer: 'return=representation',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const texto = await resposta.text();

  let data = null;

  try {
    data = texto ? JSON.parse(texto) : null;
  } catch {
    data = texto;
  }

  if (!resposta.ok) {
    const mensagem =
      data?.message ||
      data?.details ||
      data?.hint ||
      `Erro na Data API (${resposta.status}).`;

    throw new Error(mensagem);
  }

  return data;
}

// 1. Buscar todas as tarefas do usuário autenticado
export async function listarTarefas() {
  return requisicaoTarefas('?select=*&order=created_at.desc');
}

// 2. Criar tarefa
export async function criarTarefa({ titulo, descricao = '' }) {
  return requisicaoTarefas('', {
    method: 'POST',
    body: {
      titulo,
      descricao,
      status: 'pendente',
    },
  });
}

// 3. Atualizar status
export async function atualizarTarefa(id, status) {
  return requisicaoTarefas(`?id=eq.${id}`, {
    method: 'PATCH',
    body: { status },
  });
}
