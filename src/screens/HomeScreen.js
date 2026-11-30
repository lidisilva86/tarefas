// src/screens/HomeScreen.js
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { sair } from '../auth';
import {
  listarTarefas,
  criarTarefa,
  atualizarTarefa,
} from '../api/tarefas';

const STATUS = {
  pendente: { rotulo: 'Pendente', cor: '#B45309', fundo: '#FEF3C7' },
  em_andamento: { rotulo: 'Em andamento', cor: '#1D4ED8', fundo: '#DBEAFE' },
  concluida: { rotulo: 'Concluída', cor: '#047857', fundo: '#D1FAE5' },
};

const FILTROS = [
  { valor: 'todos', rotulo: 'Todas' },
  { valor: 'pendente', rotulo: 'Pendentes' },
  { valor: 'em_andamento', rotulo: 'Em andamento' },
  { valor: 'concluida', rotulo: 'Concluídas' },
];

function formatarData(iso) {
  const d = new Date(iso);

  if (isNaN(d.getTime())) return '';

  const dia = String(d.getDate()).padStart(2, '0');
  const mes = String(d.getMonth() + 1).padStart(2, '0');

  return dia + '/' + mes + '/' + d.getFullYear();
}

export default function HomeScreen({ usuario, onSair }) {
  const [tarefas, setTarefas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);

  const [erro, setErro] = useState('');
  const [erroSair, setErroSair] = useState('');

  const [saindo, setSaindo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [atualizandoStatus, setAtualizandoStatus] = useState(null);

  const [modalVisivel, setModalVisivel] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [erroFormulario, setErroFormulario] = useState('');

  const [filtro, setFiltro] = useState('todos');

  const nome = usuario?.name || 'Usuário';
  const primeiroNome = nome.split(' ')[0];
  const inicial = (usuario?.name || usuario?.email || '?')
    .charAt(0)
    .toUpperCase();

  // Carregar tarefas
  async function carregar(modo = 'inicial') {
    setErro('');

    if (modo === 'puxar') {
      setAtualizando(true);
    } else {
      setCarregando(true);
    }

    try {
      const lista = await listarTarefas();
      setTarefas(Array.isArray(lista) ? lista : []);
    } catch (e) {
      setErro(e.message || 'Não foi possível carregar as tarefas.');
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }

  useEffect(() => {
    carregar('inicial');
  }, []);

  // Logout
  async function aoSair() {
    setErroSair('');
    setSaindo(true);

    try {
      await sair();
      onSair();
    } catch (e) {
      setErroSair(e.message);
      setSaindo(false);
    }
  }

  // Criar tarefa
  async function salvarTarefa() {
    setErroFormulario('');

    if (!titulo.trim()) {
      setErroFormulario('Informe o título da tarefa.');
      return;
    }

    setSalvando(true);

    try {
      await criarTarefa({
        titulo: titulo.trim(),
        descricao: descricao.trim(),
      });

      setTitulo('');
      setDescricao('');
      setModalVisivel(false);

      await carregar('puxar');
    } catch (e) {
      setErroFormulario(e.message || 'Não foi possível criar a tarefa.');
    } finally {
      setSalvando(false);
    }
  }

  // Alterar status
  async function mudarStatus(item) {
    const proximoStatus = {
      pendente: 'em_andamento',
      em_andamento: 'concluida',
      concluida: 'pendente',
    };

    const novoStatus = proximoStatus[item.status];

    if (!novoStatus) return;

    setAtualizandoStatus(item.id);
    setErro('');

    try {
      await atualizarTarefa(item.id, novoStatus);

      setTarefas((lista) =>
        lista.map((tarefa) =>
          tarefa.id === item.id
            ? { ...tarefa, status: novoStatus }
            : tarefa
        )
      );
    } catch (e) {
      setErro(e.message || 'Não foi possível atualizar o status.');
    } finally {
      setAtualizandoStatus(null);
    }
  }

  // Resumo
  const total = tarefas.length;

  const concluidas = tarefas.filter(
    (t) => t.status === 'concluida'
  ).length;

  const abertas = total - concluidas;

  // Filtrar
  const tarefasFiltradas =
    filtro === 'todos'
      ? tarefas
      : tarefas.filter((t) => t.status === filtro);

  // Card de tarefa
  function renderCard({ item }) {
    const s = STATUS[item.status] || {
      rotulo: item.status,
      cor: '#374151',
      fundo: '#E5E7EB',
    };

    const carregandoStatus = atualizandoStatus === item.id;

    return (
      <View style={styles.card}>
        <View style={styles.cardTopo}>
          <Text style={styles.cardTitulo} numberOfLines={3}>
            {item.titulo}
          </Text>

          <View style={[styles.badge, { backgroundColor: s.fundo }]}>
            <Text style={[styles.badgeTexto, { color: s.cor }]}>
              {s.rotulo}
            </Text>
          </View>
        </View>

        {item.descricao ? (
          <Text style={styles.cardDescricao}>
            {item.descricao}
          </Text>
        ) : null}

        <Text style={styles.cardData}>
          Criada em {formatarData(item.created_at)}
        </Text>

        <TouchableOpacity
          style={[
            styles.botaoStatus,
            carregandoStatus && styles.botaoDesativado,
          ]}
          onPress={() => mudarStatus(item)}
          disabled={carregandoStatus}
        >
          {carregandoStatus ? (
            <ActivityIndicator color="#4F46E5" size="small" />
          ) : (
            <Text style={styles.botaoStatusTexto}>
              {item.status === 'pendente'
                ? 'Iniciar tarefa'
                : item.status === 'em_andamento'
                  ? 'Concluir tarefa'
                  : 'Reabrir tarefa'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    );
  }

  // Cabeçalho
  const cabecalho = (
    <View>
      <View style={styles.topo}>
        <View style={styles.avatar}>
          <Text style={styles.avatarTexto}>{inicial}</Text>
        </View>

        <View style={styles.topoTextos}>
          <Text style={styles.ola}>Olá, {primeiroNome}!</Text>
          <Text style={styles.email} numberOfLines={1}>
            {usuario?.email}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.botaoSair, saindo && styles.botaoDesativado]}
          onPress={aoSair}
          disabled={saindo}
        >
          {saindo ? (
            <ActivityIndicator color="#DC2626" size="small" />
          ) : (
            <Text style={styles.botaoSairTexto}>Sair</Text>
          )}
        </TouchableOpacity>
      </View>

      {erroSair !== '' && (
        <Text style={styles.erro}>{erroSair}</Text>
      )}

      <View style={styles.resumo}>
        <View style={styles.resumoItem}>
          <Text style={styles.resumoValor}>{total}</Text>
          <Text style={styles.resumoRotulo}>Total</Text>
        </View>

        <View style={styles.resumoItem}>
          <Text style={[styles.resumoValor, { color: '#B45309' }]}>
            {abertas}
          </Text>
          <Text style={styles.resumoRotulo}>Abertas</Text>
        </View>

        <View style={styles.resumoItem}>
          <Text style={[styles.resumoValor, { color: '#047857' }]}>
            {concluidas}
          </Text>
          <Text style={styles.resumoRotulo}>Concluídas</Text>
        </View>
      </View>

      <View style={styles.secaoTopo}>
        <Text style={styles.secao}>Minhas tarefas</Text>

        <TouchableOpacity
          style={styles.botaoAdicionar}
          onPress={() => {
            setErroFormulario('');
            setTitulo('');
            setDescricao('');
            setModalVisivel(true);
          }}
        >
          <Text style={styles.botaoAdicionarTexto}>+ Nova</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filtros}>
        {FILTROS.map((item) => {
          const selecionado = filtro === item.valor;

          return (
            <TouchableOpacity
              key={item.valor}
              style={[
                styles.filtro,
                selecionado && styles.filtroSelecionado,
              ]}
              onPress={() => setFiltro(item.valor)}
            >
              <Text
                style={[
                  styles.filtroTexto,
                  selecionado && styles.filtroTextoSelecionado,
                ]}
              >
                {item.rotulo}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {erro !== '' && (
        <View style={styles.caixaErro}>
          <Text style={styles.erro}>{erro}</Text>

          <TouchableOpacity onPress={() => carregar('inicial')}>
            <Text style={styles.tentarDeNovo}>Tentar de novo</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  // Lista vazia
  let vazio = null;

  if (carregando) {
    vazio = (
      <ActivityIndicator
        size="large"
        color="#4F46E5"
        style={{ marginTop: 32 }}
      />
    );
  } else if (erro === '') {
    vazio = (
      <View style={styles.vazio}>
        <Text style={styles.vazioTitulo}>
          {tarefas.length === 0
            ? 'Nenhuma tarefa ainda'
            : 'Nenhuma tarefa neste filtro'}
        </Text>

        <Text style={styles.vazioTexto}>
          {tarefas.length === 0
            ? 'Comece criando sua primeira tarefa!'
            : 'Não encontramos tarefas com este status.'}
        </Text>
      </View>
    );
  }

  return (
    <>
      <FlatList
        style={styles.tela}
        contentContainerStyle={styles.conteudo}
        data={tarefasFiltradas}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderCard}
        ListHeaderComponent={cabecalho}
        ListEmptyComponent={vazio}
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={() => carregar('puxar')}
            colors={['#4F46E5']}
            tintColor="#4F46E5"
          />
        }
      />

      {/* Modal de criação */}
      <Modal
        visible={modalVisivel}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisivel(false)}
      >
        <View style={styles.modalFundo}>
          <View style={styles.modal}>
            <Text style={styles.modalTitulo}>Nova tarefa</Text>

            <Text style={styles.label}>Título</Text>

            <TextInput
              style={styles.input}
              placeholder="Ex.: Estudar React Native"
              placeholderTextColor="#9CA3AF"
              value={titulo}
              onChangeText={setTitulo}
              maxLength={150}
            />

            <Text style={styles.label}>Descrição (opcional)</Text>

            <TextInput
              style={[styles.input, styles.inputDescricao]}
              placeholder="Detalhes da tarefa..."
              placeholderTextColor="#9CA3AF"
              value={descricao}
              onChangeText={setDescricao}
              multiline
              textAlignVertical="top"
              maxLength={2000}
            />

            {erroFormulario !== '' && (
              <Text style={styles.erro}>{erroFormulario}</Text>
            )}

            <View style={styles.modalBotoes}>
              <TouchableOpacity
                style={styles.botaoCancelar}
                onPress={() => setModalVisivel(false)}
                disabled={salvando}
              >
                <Text style={styles.botaoCancelarTexto}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.botaoSalvar,
                  salvando && styles.botaoDesativado,
                ]}
                onPress={salvarTarefa}
                disabled={salvando}
              >
                {salvando ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.botaoSalvarTexto}>Salvar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#F3F4F6' },
  conteudo: { padding: 20, paddingTop: 60, paddingBottom: 40 },

  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },

  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarTexto: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
  },

  topoTextos: { flex: 1, marginLeft: 12 },
  ola: { fontSize: 20, fontWeight: '700', color: '#111827' },
  email: { fontSize: 13, color: '#6B7280', marginTop: 2 },

  botaoSair: {
    borderWidth: 1.5,
    borderColor: '#DC2626',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    minWidth: 64,
    alignItems: 'center',
  },

  botaoDesativado: { opacity: 0.6 },
  botaoSairTexto: { color: '#DC2626', fontSize: 14, fontWeight: '600' },

  resumo: { flexDirection: 'row', gap: 10, marginBottom: 24 },

  resumoItem: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },

  resumoValor: { fontSize: 24, fontWeight: '700', color: '#111827' },
  resumoRotulo: { fontSize: 12, color: '#6B7280', marginTop: 2 },

  secaoTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  secao: { fontSize: 17, fontWeight: '700', color: '#111827' },

  botaoAdicionar: {
    backgroundColor: '#4F46E5',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },

  botaoAdicionarTexto: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },

  filtros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },

  filtro: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  filtroSelecionado: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },

  filtroTexto: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },

  filtroTextoSelecionado: { color: '#FFFFFF' },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },

  cardTopo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },

  cardTitulo: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },

  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgeTexto: { fontSize: 12, fontWeight: '600' },

  cardDescricao: {
    fontSize: 14,
    color: '#4B5563',
    marginTop: 8,
    lineHeight: 20,
  },

  cardData: { fontSize: 12, color: '#9CA3AF', marginTop: 10 },

  botaoStatus: {
    marginTop: 14,
    backgroundColor: '#EEF2FF',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },

  botaoStatusTexto: {
    color: '#4F46E5',
    fontSize: 14,
    fontWeight: '700',
  },

  caixaErro: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },

  erro: { color: '#DC2626', fontSize: 14, marginBottom: 8 },
  tentarDeNovo: { color: '#4F46E5', fontSize: 14, fontWeight: '600' },

  vazio: { alignItems: 'center', marginTop: 24, paddingHorizontal: 16 },
  vazioTitulo: { fontSize: 16, fontWeight: '600', color: '#374151' },
  vazioTexto: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },

  modalFundo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  modal: {
    width: '100%',
    maxWidth: 450,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
  },

  modalTitulo: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 22,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },

  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#111827',
    marginBottom: 18,
    backgroundColor: '#FFFFFF',
  },

  inputDescricao: { height: 110 },

  modalBotoes: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 10,
  },

  botaoCancelar: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
  },

  botaoCancelarTexto: {
    color: '#374151',
    fontWeight: '600',
  },

  botaoSalvar: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: '#4F46E5',
    minWidth: 100,
    alignItems: 'center',
  },

  botaoSalvarTexto: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});