import { TOPICS } from "../pages/topics.js";
import type { Topic } from "../pages/topics.js";
import type { Lang, TranslationLang } from "./lang.js";

interface TopicText {
  name: string;
  heading: string;
  description: string;
  intro: string;
  /** Why each book is on the list, by slug. */
  notes: Record<string, string>;
}

const SECOND_BRAIN =
  "building-a-second-brain-a-proven-method-to-organize-your-digital-life-and-unlock-your-creative-potential";

/** Translations of src/pages/topics.ts, by topic slug. */
const TEXTS: Record<TranslationLang, Record<string, TopicText>> = {
  pt: {
    prioritization: {
      name: "Priorização",
      heading: "Frameworks de priorização dos melhores livros",
      description:
        "Frameworks práticos de priorização de Essencialismo, A arte de fazer acontecer e outros livros, com um resumo estruturado de cada um.",
      intro:
        "Priorizar é, acima de tudo, decidir o que não fazer. Estes livros atacam o problema em níveis diferentes: escolher o que merece lugar na sua vida, definir a tarefa mais importante de hoje e cortar etapas que nem deveriam existir.",
      notes: {
        essentialism: "Comece por aqui se você tem compromissos demais. Ele dá um filtro para dizer não antes que algo chegue à lista de tarefas.",
        "eat-that-frog": "A resposta mais direta para “o que faço primeiro hoje?”: ordene as tarefas pela consequência e faça antes a mais difícil entre as importantes.",
        "getting-things-done": "Útil quando as prioridades estão confusas porque tudo mora na sua cabeça. Primeiro capture, depois escolha.",
        "18-minutes": "Liga a escolha anual de áreas de foco a um ritual diário curto, para que o dia reflita as prioridades.",
        "the-12-week-year": "Encurta o horizonte de planejamento, o que obriga a ter menos metas e mostra mais cedo se elas eram as certas.",
        "the-algorithm": "Priorização para processos: questione cada requisito e elimine etapas antes de otimizar o que sobra.",
      },
    },
    "decision-making": {
      name: "Tomada de decisão",
      heading: "Tomada de decisão: frameworks e modelos mentais",
      description:
        "Frameworks de decisão e modelos mentais de Rápido e devagar, Pensar em apostas e outros livros, com o resumo de cada um.",
      intro:
        "Boas decisões vêm de dois hábitos: perceber onde o seu próprio julgamento falha e usar um processo que funcione na incerteza. Estes livros cobrem os dois, da psicologia dos vieses às checklists para usar antes de se comprometer.",
      notes: {
        "thinking-fast-and-slow": "A base de tudo. Explica os dois modos de pensar por trás da maioria dos erros previsíveis de julgamento.",
        "thinking-in-bets": "Ensina a separar a qualidade de uma decisão da qualidade do resultado.",
        "clear-thinking": "Olha para os momentos comuns e para as proteções que impedem os seus impulsos de decidir por você.",
        "super-thinking": "Uma referência ampla de modelos mentais, boa para achar a lente certa diante de um problema desconhecido.",
        "poor-charlies-almanack": "A defesa de Charlie Munger de combinar grandes ideias de várias disciplinas, com uma checklist de decisão.",
        "seeking-wisdom": "Vai mais fundo nos erros psicológicos de julgamento e em como se proteger deles.",
        "the-signal-and-the-noise": "O livro para quando a sua decisão depende de uma previsão.",
      },
    },
    habits: {
      name: "Hábitos",
      heading: "Como criar hábitos: frameworks dos melhores livros",
      description:
        "Como criar hábitos que duram: o ciclo do hábito, as quatro leis e outros frameworks de Hábitos atômicos, O poder do hábito e mais.",
      intro:
        "Os livros sobre hábitos concordam em um ponto: força de vontade é um plano fraco. Eles divergem sobre onde agir, seja na deixa, no ambiente, na identidade por trás do comportamento ou em simplesmente agir antes de se sentir pronto.",
      notes: {
        "atomic-habits": "O mais prático do grupo: regras concretas para tornar um hábito fácil de começar e difícil de pular.",
        "the-power-of-habit": "Explica por que os hábitos funcionam, pelo ciclo de deixa, rotina e recompensa, e como mudar um que você já tem.",
        nudge: "Mostra como as opções padrão e a forma de apresentar escolhas moldam o comportamento, algo que você pode aplicar ao seu ambiente.",
        "mindset-the-new-psychology-of-success": "Trata da crença por baixo de tudo: se você vê a capacidade como fixa ou como algo que o esforço muda.",
        "the-art-of-taking-action": "Para quando a motivação nunca chega. Usa a psicologia japonesa para agir junto com sentimentos desconfortáveis.",
      },
    },
    "focus-and-productivity": {
      name: "Foco e produtividade",
      heading: "Foco e produtividade: sistemas comparados por livro",
      description:
        "Compare sistemas de produtividade de Trabalho focado, A arte de fazer acontecer, O método PARA e outros, com frameworks e resumos.",
      intro:
        "Sistemas de produtividade resolvem problemas diferentes. Alguns protegem a atenção, outros organizam a informação e outros questionam se o objetivo é fazer mais. Escolha pelo problema que você tem, não pela popularidade.",
      notes: {
        "deep-work": "Para proteger períodos longos e sem interrupção de concentração em trabalho exigente.",
        "the-time-block-planner": "O método de agenda diária que coloca essa concentração no calendário.",
        "getting-things-done": "Para lidar com muitos compromissos sem guardá-los na cabeça.",
        "the-para-method": "Para organizar notas e arquivos por quando você vai agir sobre eles.",
        [SECOND_BRAIN]: "Para transformar informação guardada em trabalho criativo concluído.",
        rest: "Defende que o descanso deliberado faz parte do trabalho e mostra como estruturá-lo.",
        "meditations-for-mortals": "Um contrapeso para quem tenta terminar tudo: aceite os limites e depois escolha.",
      },
    },
    startups: {
      name: "Startups",
      heading: "Frameworks para startups: da ideia ao crescimento",
      description:
        "Frameworks para startups de A startup enxuta, De zero a um, Atravessando o abismo e outros livros, com um resumo estruturado de cada um.",
      intro:
        "Cada fase de uma startup tem o seu erro típico. Esta lista segue a ordem em que os fundadores costumam encontrá-los: validar o problema, escolher o mercado, testar o produto, chegar ao grande público e tocar a empresa quando as coisas dão errado.",
      notes: {
        "the-mom-test": "Leia antes de construir. Mostra como perguntar aos clientes sobre a vida deles, e não sobre a sua ideia.",
        "zero-to-one": "Desafia você a encontrar algo novo em vez de competir em um mercado lotado.",
        "the-lean-startup": "Transforma um plano de produto em uma série de experimentos, com métricas que dizem quando pivotar.",
        "crossing-the-chasm": "Explica por que os primeiros usuários não levam automaticamente ao grande público.",
        "the-innovators-dilemma": "A visão do outro lado: por que empresas líderes e fortes deixam passar produtos disruptivos.",
        rework: "A defesa de continuar pequeno, lucrativo e calmo, sem investimento externo.",
        "the-hard-thing-about-hard-things": "Para os momentos sem opção boa, como demissões e crises.",
      },
    },
    leadership: {
      name: "Liderança",
      heading: "Frameworks de liderança e equipes, livro a livro",
      description:
        "Frameworks de liderança sobre confiança, propósito, motivação e conversas difíceis, de Comece pelo porquê e outros livros.",
      intro:
        "Conselhos de liderança costumam ficar no abstrato. Estes livros oferecem modelos para situações específicas: uma equipe que evita conflitos, uma missão que ninguém sabe repetir, uma conversa que você vive adiando.",
      notes: {
        "the-five-dysfunctions-of-a-team": "Um diagnóstico para equipes com dificuldades, que começa na confiança e sobe até os resultados.",
        "crucial-conversations": "Como falar com honestidade quando há muito em jogo e as emoções estão fortes.",
        "start-with-why": "Para líderes que sabem explicar o que fazem, mas não por que isso importa.",
        "drive-the-surprising-truth-about-what-motivates-us": "Mostra por que recompensas podem atrapalhar o trabalho criativo e o que motiva as pessoas de verdade.",
        principles: "O sistema de Ray Dalio para conduzir uma organização com verdade e transparência radicais.",
        "good-to-great": "Pesquisa sobre empresas que passaram de resultados bons a excelentes e os mantiveram.",
        "managing-oneself": "Começa pela primeira pessoa que você lidera: suas forças, seus valores e seu jeito de trabalhar.",
      },
    },
    "software-engineering": {
      name: "Engenharia de software",
      heading: "Livros de engenharia de software: princípios e padrões",
      description:
        "Princípios e padrões de Código limpo, Refatoração, Padrões de projetos e outros livros de software, com o resumo de cada um.",
      intro:
        "Estes livros tratam de software em escala crescente: uma função, uma base de código, um sistema e a equipe que o constrói. Também servem de referência para agentes de programação, que podem pedir uma única seção via MCP enquanto revisam código.",
      notes: {
        "clean-code": "Nomes, funções e comentários: as decisões do dia a dia que deixam o código legível.",
        refactoring: "Como melhorar a estrutura do código existente em passos pequenos, sem mudar o comportamento.",
        "test-driven-development": "O ciclo vermelho, verde, refatorar, explicado com exemplos.",
        "working-effectively-with-legacy-code": "Como pôr testes em código que não os tem, para poder alterá-lo com segurança.",
        "design-patterns": "O catálogo original de 23 soluções com nome para problemas recorrentes de projeto.",
        "clean-architecture": "Onde traçar fronteiras para que as regras de negócio não dependam de frameworks nem de bancos de dados.",
        "designing-data-intensive-applications": "As escolhas por trás dos bancos de dados e dos sistemas distribuídos.",
        "the-pragmatic-programmer": "Hábitos e bom senso para uma carreira inteira em software.",
        "the-mythical-man-month": "Por que pôr mais gente em um projeto atrasado o atrasa ainda mais, e outras lições sobre gerir software.",
      },
    },
    "persuasion-and-negotiation": {
      name: "Persuasão e negociação",
      heading: "Frameworks de persuasão e negociação",
      description:
        "Frameworks de persuasão e negociação de Negocie como se sua vida dependesse disso, As armas da persuasão e outros, com resumos.",
      intro:
        "Persuasão funciona na conversa e na escrita. Os primeiros livros daqui ajudam a negociar e a criar relações cara a cara; os últimos aplicam uma psicologia parecida ao marketing e aos textos de venda.",
      notes: {
        "never-split-the-difference": "Negociação baseada em empatia tática, com técnicas para usar já na próxima conversa.",
        "influence-the-psychology-of-persuasion": "Os princípios que levam as pessoas a dizer sim e como se defender deles.",
        "how-to-win-friends-and-influence-people": "O clássico sobre conquistar simpatia por interesse genuíno nas outras pessoas.",
        "crucial-conversations": "Para divergências em que a relação importa tanto quanto o resultado.",
        "building-a-storybrand": "Deixa a mensagem de marketing clara ao fazer do cliente o herói.",
        "breakthrough-advertising": "Sobre canalizar um desejo que já existe, em vez de tentar criar um.",
      },
    },
  },

  es: {
    prioritization: {
      name: "Priorización",
      heading: "Modelos de priorización de los mejores libros",
      description:
        "Modelos prácticos de priorización de Esencialismo, Organízate con eficacia y otros libros, con un resumen estructurado de cada uno.",
      intro:
        "Priorizar es, sobre todo, decidir qué no hacer. Estos libros atacan el problema en distintos niveles: elegir qué merece un lugar en tu vida, definir la tarea más importante de hoy y eliminar pasos que ni siquiera deberían existir.",
      notes: {
        essentialism: "Empieza por aquí si tienes demasiados compromisos. Te da un filtro para decir no antes de que algo llegue a la lista de tareas.",
        "eat-that-frog": "La respuesta más directa a “¿qué hago primero hoy?”: ordena las tareas por su consecuencia y haz antes la más difícil de las importantes.",
        "getting-things-done": "Útil cuando las prioridades no están claras porque todo vive en tu cabeza. Primero captura, después elige.",
        "18-minutes": "Conecta la elección anual de áreas de enfoque con un ritual diario breve, para que el día refleje las prioridades.",
        "the-12-week-year": "Acorta el horizonte de planificación, lo que obliga a tener menos metas y muestra antes si eran las correctas.",
        "the-algorithm": "Priorización para procesos: cuestiona cada requisito y elimina pasos antes de optimizar lo que queda.",
      },
    },
    "decision-making": {
      name: "Toma de decisiones",
      heading: "Toma de decisiones: marcos y modelos mentales",
      description:
        "Marcos de decisión y modelos mentales de Pensar rápido, pensar despacio, Pensar en apuestas y otros libros, con el resumen de cada uno.",
      intro:
        "Las buenas decisiones nacen de dos hábitos: notar dónde falla tu propio juicio y usar un proceso que funcione en la incertidumbre. Estos libros cubren ambos, de la psicología de los sesgos a las listas de control que puedes usar antes de comprometerte.",
      notes: {
        "thinking-fast-and-slow": "La base de todo. Explica los dos modos de pensar detrás de la mayoría de los errores previsibles de juicio.",
        "thinking-in-bets": "Enseña a separar la calidad de una decisión de la calidad de su resultado.",
        "clear-thinking": "Se centra en los momentos comunes y en las protecciones que impiden que tus impulsos decidan por ti.",
        "super-thinking": "Una referencia amplia de modelos mentales, útil para dar con la perspectiva adecuada ante un problema desconocido.",
        "poor-charlies-almanack": "La defensa de Charlie Munger de combinar grandes ideas de muchas disciplinas, con una lista de control para decidir.",
        "seeking-wisdom": "Profundiza en los errores psicológicos de juicio y en cómo protegerse de ellos.",
        "the-signal-and-the-noise": "El que conviene leer cuando tu decisión depende de un pronóstico.",
      },
    },
    habits: {
      name: "Hábitos",
      heading: "Cómo crear hábitos: modelos de los mejores libros",
      description:
        "Cómo crear hábitos que duren: el bucle del hábito, las cuatro leyes y otros modelos de Hábitos atómicos, El poder de los hábitos y más.",
      intro:
        "Los libros sobre hábitos coinciden en algo: la fuerza de voluntad es un plan débil. Difieren en dónde actuar, ya sea en la señal, en el entorno, en la identidad detrás de la conducta o en simplemente actuar antes de sentirse listo.",
      notes: {
        "atomic-habits": "El más práctico del grupo: reglas concretas para que un hábito sea fácil de empezar y difícil de saltarse.",
        "the-power-of-habit": "Explica por qué funcionan los hábitos, con el bucle de señal, rutina y recompensa, y cómo cambiar uno que ya tienes.",
        nudge: "Muestra cómo las opciones por defecto y la forma de presentar las elecciones moldean la conducta, algo que puedes aplicar a tu entorno.",
        "mindset-the-new-psychology-of-success": "Trata la creencia de fondo: si ves la capacidad como algo fijo o como algo que el esfuerzo puede cambiar.",
        "the-art-of-taking-action": "Para cuando la motivación nunca llega. Se apoya en la psicología japonesa para actuar junto a los sentimientos incómodos.",
      },
    },
    "focus-and-productivity": {
      name: "Enfoque y productividad",
      heading: "Enfoque y productividad: sistemas comparados",
      description:
        "Compara sistemas de productividad de Céntrate, Organízate con eficacia, El método PARA y otros libros, con modelos y resúmenes.",
      intro:
        "Los sistemas de productividad resuelven problemas distintos. Algunos protegen la atención, otros organizan la información y otros cuestionan si el objetivo es hacer más. Elige por el problema que tienes, no por la popularidad.",
      notes: {
        "deep-work": "Para proteger períodos largos y sin interrupciones de concentración en trabajo exigente.",
        "the-time-block-planner": "El método de agenda diaria que lleva esa concentración al calendario.",
        "getting-things-done": "Para manejar muchos compromisos sin guardarlos en la cabeza.",
        "the-para-method": "Para organizar notas y archivos según cuándo vas a actuar sobre ellos.",
        [SECOND_BRAIN]: "Para convertir información guardada en trabajo creativo terminado.",
        rest: "Sostiene que el descanso deliberado es parte del trabajo y muestra cómo estructurarlo.",
        "meditations-for-mortals": "Un contrapeso para quien intenta terminarlo todo: acepta los límites y después elige.",
      },
    },
    startups: {
      name: "Startups",
      heading: "Modelos para startups: de la idea al crecimiento",
      description:
        "Modelos para startups de El método Lean Startup, De cero a uno, Cruzando el abismo y otros libros, con un resumen estructurado de cada uno.",
      intro:
        "Cada etapa de una startup tiene su error típico. Esta lista sigue el orden en que los fundadores suelen encontrarlos: validar el problema, elegir el mercado, probar el producto, llegar al gran público y dirigir la empresa cuando las cosas salen mal.",
      notes: {
        "the-mom-test": "Léelo antes de construir. Muestra cómo preguntar a los clientes por su vida y no por tu idea.",
        "zero-to-one": "Te reta a encontrar algo nuevo en lugar de competir en un mercado saturado.",
        "the-lean-startup": "Convierte un plan de producto en una serie de experimentos, con métricas que indican cuándo pivotar.",
        "crossing-the-chasm": "Explica por qué los primeros usuarios no llevan automáticamente al gran público.",
        "the-innovators-dilemma": "La mirada desde el otro lado: por qué las empresas líderes dejan pasar productos disruptivos.",
        rework: "La defensa de seguir siendo pequeño, rentable y tranquilo, sin financiación externa.",
        "the-hard-thing-about-hard-things": "Para los momentos sin una buena opción, como los despidos y las crisis.",
      },
    },
    leadership: {
      name: "Liderazgo",
      heading: "Modelos de liderazgo y equipos, libro a libro",
      description:
        "Modelos de liderazgo sobre confianza, propósito, motivación y conversaciones difíciles, de Empieza con el porqué y otros libros.",
      intro:
        "Los consejos de liderazgo suelen quedarse en lo abstracto. Estos libros ofrecen modelos para situaciones concretas: un equipo que evita los conflictos, una misión que nadie sabe repetir, una conversación que sigues postergando.",
      notes: {
        "the-five-dysfunctions-of-a-team": "Un diagnóstico para equipos con dificultades, que empieza en la confianza y llega hasta los resultados.",
        "crucial-conversations": "Cómo hablar con honestidad cuando hay mucho en juego y las emociones son fuertes.",
        "start-with-why": "Para líderes que saben explicar qué hacen, pero no por qué importa.",
        "drive-the-surprising-truth-about-what-motivates-us": "Muestra por qué las recompensas pueden perjudicar el trabajo creativo y qué motiva de verdad a las personas.",
        principles: "El sistema de Ray Dalio para dirigir una organización con verdad y transparencia radicales.",
        "good-to-great": "Investigación sobre empresas que pasaron de resultados buenos a sobresalientes y los sostuvieron.",
        "managing-oneself": "Empieza por la primera persona que lideras: tus fortalezas, tus valores y tu forma de trabajar.",
      },
    },
    "software-engineering": {
      name: "Ingeniería de software",
      heading: "Libros de ingeniería de software: principios y patrones",
      description:
        "Principios y patrones de Código limpio, Refactoring, Patrones de diseño y otros libros de software, con el resumen de cada uno.",
      intro:
        "Estos libros tratan el software en escala creciente: una función, una base de código, un sistema y el equipo que lo construye. También sirven de referencia para agentes de programación, que pueden pedir una sola sección vía MCP mientras revisan código.",
      notes: {
        "clean-code": "Nombres, funciones y comentarios: las decisiones cotidianas que hacen legible el código.",
        refactoring: "Cómo mejorar la estructura del código existente en pasos pequeños, sin cambiar su comportamiento.",
        "test-driven-development": "El ciclo rojo, verde, refactorizar, explicado con ejemplos.",
        "working-effectively-with-legacy-code": "Cómo poner bajo pruebas un código que no las tiene, para poder cambiarlo con seguridad.",
        "design-patterns": "El catálogo original de 23 soluciones con nombre para problemas recurrentes de diseño.",
        "clean-architecture": "Dónde trazar límites para que las reglas de negocio no dependan de frameworks ni de bases de datos.",
        "designing-data-intensive-applications": "Las decisiones de compromiso detrás de las bases de datos y los sistemas distribuidos.",
        "the-pragmatic-programmer": "Hábitos y criterio para toda una carrera en software.",
        "the-mythical-man-month": "Por qué sumar gente a un proyecto atrasado lo atrasa aún más, y otras lecciones sobre gestionar software.",
      },
    },
    "persuasion-and-negotiation": {
      name: "Persuasión y negociación",
      heading: "Modelos de persuasión y negociación",
      description:
        "Modelos de persuasión y negociación de Rompe la barrera del no, Influencia, Cómo ganar amigos y otros libros, con sus resúmenes.",
      intro:
        "La persuasión funciona en la conversación y en la escritura. Los primeros libros te ayudan a negociar y a crear relaciones cara a cara; los últimos aplican una psicología parecida al marketing y a los textos de venta.",
      notes: {
        "never-split-the-difference": "Negociación basada en la empatía táctica, con técnicas para usar en tu próxima conversación.",
        "influence-the-psychology-of-persuasion": "Los principios que llevan a la gente a decir que sí y cómo defenderte de ellos.",
        "how-to-win-friends-and-influence-people": "El clásico sobre ganarse a los demás con un interés genuino por ellos.",
        "crucial-conversations": "Para desacuerdos en los que la relación importa tanto como el resultado.",
        "building-a-storybrand": "Aclara un mensaje de marketing al convertir al cliente en el héroe.",
        "breakthrough-advertising": "Sobre canalizar un deseo que ya existe, en lugar de intentar crearlo.",
      },
    },
  },
};

/** The topics that exist in a language. One without a translation is only in English. */
export function topicsIn(lang: Lang): Topic[] {
  if (lang === "en") return TOPICS;
  return TOPICS.flatMap((topic) => {
    const text = TEXTS[lang][topic.slug];
    if (!text) return [];
    const { notes, ...rest } = text;
    return [
      {
        ...rest,
        slug: topic.slug,
        books: topic.books.flatMap(({ slug }) => (notes[slug] ? [{ slug, note: notes[slug] }] : [])),
      },
    ];
  });
}
