import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Prisma } from "../../src/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

// Senha de desenvolvimento/demonstração — trocar antes de qualquer uso real.
const DEV_PASSWORD = "evolui123";

async function seedUsers() {
  const passwordHash = await bcrypt.hash(DEV_PASSWORD, 10);
  const founder = await prisma.user.upsert({
    where: { email: "lais@evoluifinance.com.br" },
    update: { passwordHash },
    create: {
      name: "Laís Barros Saito",
      email: "lais@evoluifinance.com.br",
      role: "SUPERADMIN",
      passwordHash,
    },
  });
  const analyst = await prisma.user.upsert({
    where: { email: "analista@evoluifinance.com.br" },
    update: { passwordHash },
    create: {
      name: "Analista Financeiro",
      email: "analista@evoluifinance.com.br",
      role: "EVOLUI_ANALYST",
      passwordHash,
    },
  });
  return { founder, analyst };
}

/** Vincula o analista (carteira) aos tenants de demonstração — SUPERADMIN não precisa, vê tudo pela role. */
async function seedUserTenants(analystId: string) {
  const demoTenantIds = ["cmrqqh17l0000lchzt4btyxna", "cmrqsn85l001qlchzu2u6jxlt"];
  for (const tenantId of demoTenantIds) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) continue;
    await prisma.userTenant.upsert({
      where: { userId_tenantId: { userId: analystId, tenantId } },
      update: { status: "ACTIVE" },
      create: {
        userId: analystId,
        tenantId,
        role: "EVOLUI_ANALYST",
        status: "ACTIVE",
      },
    });
  }
}

async function seedEvoluiTenant() {
  const tenant = await prisma.tenant.upsert({
    where: { id: "evolui-internal-tenant" },
    update: {},
    create: {
      id: "evolui-internal-tenant",
      name: "Evolui Finance",
      isEvoluiAdmin: true,
    },
  });
  await prisma.company.upsert({
    where: { id: "evolui-internal-company" },
    update: {},
    create: {
      id: "evolui-internal-company",
      tenantId: tenant.id,
      legalName: "Evolui Finance",
      document: "00000000000000",
    },
  });
  return tenant;
}

interface DefaultAccount {
  code: string;
  name: string;
  kind:
    | "RECEITA"
    | "CUSTO_DIRETO"
    | "DESPESA_PESSOAL"
    | "DESPESA_ADMINISTRATIVA"
    | "DESPESA_COMERCIAL"
    | "DESPESA_FINANCEIRA"
    | "TRIBUTO"
    | "INVESTIMENTO";
  nature: "DEVEDORA" | "CREDORA";
  level: "SINTETICA" | "ANALITICA";
  parentCode?: string;
}

const DEFAULT_CHART: DefaultAccount[] = [
  { code: "1", name: "Receitas", kind: "RECEITA", nature: "CREDORA", level: "SINTETICA" },
  { code: "1.1", name: "Honorários Contratuais", kind: "RECEITA", nature: "CREDORA", level: "ANALITICA", parentCode: "1" },
  { code: "1.2", name: "Honorários de Êxito", kind: "RECEITA", nature: "CREDORA", level: "ANALITICA", parentCode: "1" },
  { code: "1.3", name: "Reembolsos de Clientes", kind: "RECEITA", nature: "CREDORA", level: "ANALITICA", parentCode: "1" },

  { code: "2", name: "Custos Diretos", kind: "CUSTO_DIRETO", nature: "DEVEDORA", level: "SINTETICA" },
  { code: "2.1", name: "Custas Processuais", kind: "CUSTO_DIRETO", nature: "DEVEDORA", level: "ANALITICA", parentCode: "2" },
  { code: "2.2", name: "Repasses a Correspondentes", kind: "CUSTO_DIRETO", nature: "DEVEDORA", level: "ANALITICA", parentCode: "2" },

  { code: "3", name: "Despesas com Pessoal", kind: "DESPESA_PESSOAL", nature: "DEVEDORA", level: "SINTETICA" },
  { code: "3.1", name: "Pró-labore", kind: "DESPESA_PESSOAL", nature: "DEVEDORA", level: "ANALITICA", parentCode: "3" },
  { code: "3.2", name: "Salários e Encargos", kind: "DESPESA_PESSOAL", nature: "DEVEDORA", level: "ANALITICA", parentCode: "3" },

  { code: "4", name: "Despesas Administrativas", kind: "DESPESA_ADMINISTRATIVA", nature: "DEVEDORA", level: "SINTETICA" },
  { code: "4.1", name: "Aluguel", kind: "DESPESA_ADMINISTRATIVA", nature: "DEVEDORA", level: "ANALITICA", parentCode: "4" },
  { code: "4.2", name: "Software e Assinaturas", kind: "DESPESA_ADMINISTRATIVA", nature: "DEVEDORA", level: "ANALITICA", parentCode: "4" },
  { code: "4.3", name: "Material de Escritório", kind: "DESPESA_ADMINISTRATIVA", nature: "DEVEDORA", level: "ANALITICA", parentCode: "4" },

  { code: "5", name: "Despesas Comerciais", kind: "DESPESA_COMERCIAL", nature: "DEVEDORA", level: "SINTETICA" },
  { code: "5.1", name: "Marketing e Publicidade", kind: "DESPESA_COMERCIAL", nature: "DEVEDORA", level: "ANALITICA", parentCode: "5" },

  { code: "6", name: "Despesas Financeiras", kind: "DESPESA_FINANCEIRA", nature: "DEVEDORA", level: "SINTETICA" },
  { code: "6.1", name: "Juros e Multas", kind: "DESPESA_FINANCEIRA", nature: "DEVEDORA", level: "ANALITICA", parentCode: "6" },
  { code: "6.2", name: "Tarifas Bancárias", kind: "DESPESA_FINANCEIRA", nature: "DEVEDORA", level: "ANALITICA", parentCode: "6" },

  { code: "7", name: "Tributos", kind: "TRIBUTO", nature: "DEVEDORA", level: "SINTETICA" },
  { code: "7.1", name: "Impostos sobre Serviços", kind: "TRIBUTO", nature: "DEVEDORA", level: "ANALITICA", parentCode: "7" },

  { code: "8", name: "Investimentos", kind: "INVESTIMENTO", nature: "DEVEDORA", level: "SINTETICA" },
  { code: "8.1", name: "Equipamentos", kind: "INVESTIMENTO", nature: "DEVEDORA", level: "ANALITICA", parentCode: "8" },
];

async function seedDefaultChartOfAccounts(evoluiTenantId: string) {
  const codeToId = new Map<string, string>();
  for (const account of DEFAULT_CHART) {
    const parentId = account.parentCode ? codeToId.get(account.parentCode) : undefined;
    const created = await prisma.chartOfAccount.upsert({
      where: { tenantId_code: { tenantId: evoluiTenantId, code: account.code } },
      update: {},
      create: {
        tenantId: evoluiTenantId,
        code: account.code,
        name: account.name,
        kind: account.kind,
        nature: account.nature,
        level: account.level,
        isDefault: true,
        parentId,
      },
    });
    codeToId.set(account.code, created.id);
  }
}

/* Conteúdo portado de Evolui_Finance_-_Sistema_DiagnosticoFinanceiro.html (protótipo do usuário) */
const DIAGNOSTIC_BLOCKS: { n: number; title: string }[] = [
  { n: 1, title: "Relação com os Números" },
  { n: 2, title: "Fluxo de Caixa e Planejamento" },
  { n: 3, title: "Tomada de Decisão" },
  { n: 4, title: "Controles e Processos" },
  { n: 5, title: "Visão Estratégica" },
];

const DIAGNOSTIC_QUESTIONS: {
  n: number;
  blockN: number;
  text: string;
  options: { letter: string; text: string; points: number }[];
}[] = [
  { n: 1, blockN: 1, text: "Você sabe quanto o escritório faturou no mês passado?", options: [
    { letter: "A", text: "Não sei.", points: 1 },
    { letter: "B", text: "Tenho uma ideia aproximada.", points: 2 },
    { letter: "C", text: "Sei o valor faturado.", points: 3 },
    { letter: "D", text: "Sei o valor faturado, recebido e ainda pendente.", points: 4 },
  ] },
  { n: 2, blockN: 1, text: "Com que frequência você analisa os relatórios financeiros do escritório?", options: [
    { letter: "A", text: "Quase nunca.", points: 1 },
    { letter: "B", text: "Quando o caixa aperta.", points: 2 },
    { letter: "C", text: "Mensalmente.", points: 3 },
    { letter: "D", text: "Semanalmente.", points: 4 },
  ] },
  { n: 3, blockN: 1, text: "Você sabe quanto o escritório precisa faturar para pagar todos os custos?", options: [
    { letter: "A", text: "Não sei.", points: 1 },
    { letter: "B", text: "Tenho uma estimativa.", points: 2 },
    { letter: "C", text: "Conheço o ponto de equilíbrio mensal.", points: 3 },
    { letter: "D", text: "Acompanho o ponto de equilíbrio mensalmente.", points: 4 },
  ] },
  { n: 4, blockN: 1, text: "Como você se sente ao analisar os números do escritório?", options: [
    { letter: "A", text: "Evito, pois não me sinto confortável.", points: 1 },
    { letter: "B", text: "Analiso apenas o necessário.", points: 2 },
    { letter: "C", text: "Entendo os principais números.", points: 3 },
    { letter: "D", text: "Uso os números para tomar decisões.", points: 4 },
  ] },
  { n: 5, blockN: 2, text: "Como você sabe se haverá dinheiro para pagar as contas do próximo mês?", options: [
    { letter: "A", text: "Consulto apenas o saldo bancário.", points: 1 },
    { letter: "B", text: "Tenho uma ideia das principais contas.", points: 2 },
    { letter: "C", text: "Tenho controle de contas a pagar e receber.", points: 3 },
    { letter: "D", text: "Tenho fluxo de caixa projetado para os próximos meses.", points: 4 },
  ] },
  { n: 6, blockN: 2, text: "Quando os honorários atrasam e o caixa aperta, o que acontece?", options: [
    { letter: "A", text: "Uso dinheiro pessoal ou crédito.", points: 1 },
    { letter: "B", text: "Adio alguns pagamentos.", points: 2 },
    { letter: "C", text: "Reorganizo o caixa e intensifico as cobranças.", points: 3 },
    { letter: "D", text: "Consigo prever e agir antes do problema.", points: 4 },
  ] },
  { n: 7, blockN: 2, text: "Como são tratadas as finanças pessoais dos sócios e as do escritório?", options: [
    { letter: "A", text: "Os recursos são misturados.", points: 1 },
    { letter: "B", text: "As contas são separadas, mas existem retiradas informais.", points: 2 },
    { letter: "C", text: "Existe pró-labore definido.", points: 3 },
    { letter: "D", text: "Existe pró-labore e política de distribuição de lucros.", points: 4 },
  ] },
  { n: 8, blockN: 2, text: "O escritório possui reserva financeira?", options: [
    { letter: "A", text: "Não possui.", points: 1 },
    { letter: "B", text: "Possui apenas quando sobra dinheiro.", points: 2 },
    { letter: "C", text: "Possui reserva para algumas despesas.", points: 3 },
    { letter: "D", text: "Possui reserva formal e meta de capital de giro.", points: 4 },
  ] },
  { n: 9, blockN: 3, text: "Quando o escritório pretende investir, como a decisão é tomada?", options: [
    { letter: "A", text: "Pela urgência ou necessidade do momento.", points: 1 },
    { letter: "B", text: "Verifico o custo e o saldo disponível.", points: 2 },
    { letter: "C", text: "Analiso o impacto no caixa.", points: 3 },
    { letter: "D", text: "Analiso custo, retorno, prazo e risco.", points: 4 },
  ] },
  { n: 10, blockN: 3, text: "O escritório possui orçamento anual ou projeção financeira?", options: [
    { letter: "A", text: "Não possui.", points: 1 },
    { letter: "B", text: "Possui apenas metas de faturamento.", points: 2 },
    { letter: "C", text: "Possui orçamento anual de receitas e despesas.", points: 3 },
    { letter: "D", text: "Possui orçamento e acompanhamento do previsto versus realizado.", points: 4 },
  ] },
  { n: 11, blockN: 3, text: "Como você avalia o desempenho financeiro do escritório?", options: [
    { letter: "A", text: "Pelo saldo bancário.", points: 1 },
    { letter: "B", text: "Pelo faturamento mensal.", points: 2 },
    { letter: "C", text: "Pelo faturamento, despesas e lucro.", points: 3 },
    { letter: "D", text: "Por indicadores financeiros e metas.", points: 4 },
  ] },
  { n: 12, blockN: 3, text: "Ao contratar um advogado, colaborador ou fornecedor, como o impacto é avaliado?", options: [
    { letter: "A", text: "Avalio apenas a necessidade.", points: 1 },
    { letter: "B", text: "Calculo o custo mensal.", points: 2 },
    { letter: "C", text: "Comparo o custo com o faturamento esperado.", points: 3 },
    { letter: "D", text: "Analiso custo, produtividade, retorno e impacto no caixa.", points: 4 },
  ] },
  { n: 13, blockN: 4, text: "As contas a pagar e receber estão organizadas em algum sistema?", options: [
    { letter: "A", text: "Não estão organizadas.", points: 1 },
    { letter: "B", text: "Estão em anotações ou planilhas desatualizadas.", points: 2 },
    { letter: "C", text: "Estão em planilha ou sistema atualizado.", points: 3 },
    { letter: "D", text: "Estão em sistema com responsáveis e alertas.", points: 4 },
  ] },
  { n: 14, blockN: 4, text: "Com que frequência a conciliação bancária é realizada?", options: [
    { letter: "A", text: "Não é realizada.", points: 1 },
    { letter: "B", text: "Apenas quando aparece alguma diferença.", points: 2 },
    { letter: "C", text: "Mensalmente.", points: 3 },
    { letter: "D", text: "Semanalmente ou diariamente.", points: 4 },
  ] },
  { n: 15, blockN: 4, text: "Existe processo definido para emissão de notas fiscais e faturamento de honorários?", options: [
    { letter: "A", text: "Não existe processo.", points: 1 },
    { letter: "B", text: "Existe um processo básico, com falhas.", points: 2 },
    { letter: "C", text: "Existe rotina definida de emissão e conferência.", points: 3 },
    { letter: "D", text: "O faturamento é controlado por contrato e serviço realizado.", points: 4 },
  ] },
  { n: 16, blockN: 4, text: "Como são tratados os impostos do escritório?", options: [
    { letter: "A", text: "A contabilidade cuida e eu não acompanho.", points: 1 },
    { letter: "B", text: "Sei quais impostos pago, mas não planejo.", points: 2 },
    { letter: "C", text: "Acompanho valores e vencimentos.", points: 3 },
    { letter: "D", text: "Faço provisionamento e planejamento tributário.", points: 4 },
  ] },
  { n: 17, blockN: 5, text: "Você sabe qual percentual do faturamento representa lucro líquido?", options: [
    { letter: "A", text: "Não sei.", points: 1 },
    { letter: "B", text: "Tenho uma ideia aproximada.", points: 2 },
    { letter: "C", text: "Conheço a margem líquida do escritório.", points: 3 },
    { letter: "D", text: "Acompanho a margem e sua evolução mensal.", points: 4 },
  ] },
  { n: 18, blockN: 5, text: "Qual é o principal objetivo ao realizar este diagnóstico?", options: [
    { letter: "A", text: "Entender por que falta dinheiro.", points: 1 },
    { letter: "B", text: "Organizar as finanças do escritório.", points: 2 },
    { letter: "C", text: "Melhorar controles, caixa e lucro.", points: 3 },
    { letter: "D", text: "Estruturar o crescimento com metas e indicadores.", points: 4 },
  ] },
  { n: 19, blockN: 5, text: "O escritório possui metas financeiras definidas?", options: [
    { letter: "A", text: "Não possui.", points: 1 },
    { letter: "B", text: "Possui apenas meta de faturamento.", points: 2 },
    { letter: "C", text: "Possui metas de faturamento, despesas e lucro.", points: 3 },
    { letter: "D", text: "Possui metas por área, unidade ou período.", points: 4 },
  ] },
  { n: 20, blockN: 5, text: "Como o escritório acompanha sua evolução financeira?", options: [
    { letter: "A", text: "Não acompanha.", points: 1 },
    { letter: "B", text: "Compara apenas o saldo ou faturamento.", points: 2 },
    { letter: "C", text: "Compara os resultados entre os meses.", points: 3 },
    { letter: "D", text: "Acompanha metas, indicadores e tendências.", points: 4 },
  ] },
];

async function seedDiagnosticTemplate() {
  const blockIdByN = new Map<number, string>();
  for (const block of DIAGNOSTIC_BLOCKS) {
    const created = await prisma.diagnosticTemplateBlock.upsert({
      where: { n: block.n },
      update: { title: block.title },
      create: { n: block.n, title: block.title },
    });
    blockIdByN.set(block.n, created.id);
  }
  for (const question of DIAGNOSTIC_QUESTIONS) {
    const blockId = blockIdByN.get(question.blockN);
    if (!blockId) continue;
    await prisma.diagnosticTemplateQuestion.upsert({
      where: { n: question.n },
      update: { text: question.text, options: question.options as unknown as Prisma.InputJsonValue, blockId },
      create: { n: question.n, text: question.text, options: question.options as unknown as Prisma.InputJsonValue, blockId },
    });
  }
}

async function main() {
  console.log("Seeding usuários...");
  const { analyst } = await seedUsers();
  console.log("Seeding vínculos usuário-tenant...");
  await seedUserTenants(analyst.id);
  console.log("Seeding tenant interno Evolui...");
  const evoluiTenant = await seedEvoluiTenant();
  console.log("Seeding plano de contas padrão...");
  await seedDefaultChartOfAccounts(evoluiTenant.id);
  console.log("Seeding template de diagnóstico...");
  await seedDiagnosticTemplate();
  console.log("Seed concluído.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
