// Vocabulary for local title and syllabus analysis. Course-specific materials stay out of the public site.
const areas={
 industrial:['Engineering and control','science',/industrial (?:automation|engineering)|control (?:systems|theory)|fluid dynamics|electronics|manufacturing|mechanical|thermodynamics|circuit|materials science|electrical|methods in engineering|engineering mechanics|civil engineering|embedded systems|робототех|автоматизац|електроні|електротех|механік[аиу] рідин|теорі.{1,3} керуван|систем.{0,3} керуван|інженерн.{1,3} (?:механік|математик)/],
 venture:['Business and entrepreneurship','business',/\bbusiness(?:man|men|woman|women)?\b|venture capital|venture creation|entrepreneur|start ?up|бізнес|стартап|підприємниц/],
 people:['Teams and leadership','business',/human resources|recruitment|teamwork|leadership|organizational|people management|\bhr\b|персонал|командн.{1,3} робот|лідерств|організаційн.{1,3} поведін/],
 communication:['Speaking and negotiation','arts',/public speaking|presentations?|negotiat|interpersonal|debating|rhetoric|persua|ораторськ|публічн.{1,3} виступ|переговор|презентац|риторик|дебат/],
 health:['Health and medicine','science',/epidemiolog|clinical|medical|medicine|pharma|health|медицин|медичн|здоров[яʼ]|епідеміолог|фармац/],
 probability:['Probability','math',/probabilit|martingale|stochastic|random variable|concentration inequal|ймовірн|випадков|стохаст|мартингал/],
 stochastic:['Stochastic processes','math',/stochastic process|markov|brownian|wiener process|random walk|poisson process|ланцюг.{1,5}марков|випадков.{0,4} процес|броунів/],
 matrices:['Linear algebra','math',/linear algebra|linear operator|eigenval|singular value|matrix|matrices|vector space|лінійн.{0,3} алгебр|матриц|власн.{1,3} значенн/],
 randommatrix:['Random matrices','math',/random matri|wigner matri|wishart|випадков.{0,3} матриц/],
 optimization:['Optimization','math',/optimi[zs]|operations? research|linear programming|integer programming|gradient descent|оптиміз|дослідження операці|лінійн.{1,3} програмуван/],
 decision:['Operations research','math',/operations? research|transportation problem|linear programming|simplex|duality in linear|network flow|decision theory|дослідження операці|транспортн.{1,3} задач|симплекс/],
 transport:['Optimal transport','math',/optimal transport|wasserstein|оптимальн.{1,3} транспорт/],
 computational:['Computational methods','math',/computational (?:experiments?|method|math)|numerical|experimental math|numerically|чисельн|методи обчисл|обчислювальн.{0,3} (?:експер|метод)|експериментальн.{0,3} матем/],
 models:['Mathematical modeling','math',/mathematical model(?:l?ing|s)?|applied modell?ing|simulation|monte carlo|математичн.{0,3} модел|імітаційн|монте карло/],
 analysis:['Mathematical analysis','math',/mathematical analysis|calculus|approximation theory|multivariable analysis|(?:real|functional|complex|multivariate|fourier|harmonic|numerical|asymptotic) analysis|hilbert space|математичн.{0,3} аналіз|функціональн.{0,3} аналіз|числення/],
 equations:['Differential equations','math',/differential equation|\b(?:pde|ode)s?\b|wave equation|heat equation|диференціальн.{0,3} рівнян|рівняння математичної фізик/],
 dynamics:['Dynamical systems','math',/dynamical system|ergodic|chaos theory|динамічн.{0,3} систем|ергодичн/],
 algebra:['Algebra','math',/\balgebra\b|galois|group theory|ring theory|fields and rings|modules over|алгебр|теорі.{0,2} груп|галуа/],
 geometry:['Geometry','math',/geometry|geometric method|manifold|геометр|многовид/],
 topology:['Topology','math',/topolog|metric space|homolog|cohomolog|sheaves|тополог|метричн.{0,4} простор|когомолог/],
 number:['Number theory','math',/number theory|theory of numbers|diophant|prime number|modular arithmetic|теорі.{0,2} чисел|прост.{0,3} числ/],
 discrete:['Discrete mathematics','math',/combinatori|discrete math|discrete applied math|дискретн.{0,4} математик|комбінатор/],
 graphs:['Graph theory','math',/graph theory|graph algorithm|planar graph|network flow|теорі.{0,2} граф|графов.{0,2} алгоритм/],
 logic:['Logic and proofs','math',/mathematical logic|formal (?:logic|proof|reasoning)|theorem prov|logical definability|mathematical reasoning|logic and set|proof assistant|математичн.{0,3} логік|доведення теорем/],
 formal:['Automata and languages','code',/automata|formal language|regular language|turing machine|context free language|automatic sequence|автомат.{0,2} (?:і|та)|формальн.{0,3} мов|машин.{0,2} тюрінг/],
 computability:['Theory of computation','code',/theory of computation|computability|decidabili|decidable|computation(?:al)? complexity|turing machine|automatic sequence|теорі.{0,2} обчисл|обчислюван|розв язност/],
 algorithms:['Algorithms','code',/algorithm|data structures|dynamic programming|алгоритм|структур.{0,2} даних/],
 programming:['Programming','code',/programming|python|software development|javascript|program code|програмуван|розробк.{0,2} програм/],
 systems:['Software systems','code',/microservices?|software engineering|distributed system|system design|operating system|cloud computing|мікросервіс|операційн.{0,3} систем|розподілен.{0,3} систем/],
 robotics:['Robotics','code',/robotic|autonomous systems?|mechatronic|робототех/],
 graphics:['Computer graphics','code',/computer graphics|game engine|game development|3d rendering|комп ютерн.{0,3} графік|розробка ігор/],
 learning:['Machine learning','ai',/machine learning|deep learning|neural net|statistical learning|supervised learning|\bml\b|машинн.{0,4} навчан|глибок.{0,4} навчан|нейронн.{0,4} мереж/],
 neural:['Neural networks','ai',/neural net|deep learning|backpropagation|convolutional network|нейронн.{0,4} мереж|глибок.{0,4} навчан/],
 ai:['Artificial intelligence','ai',/artificial intelligence|\bai\b|\bllms?\b|intelligent agent|штучн.{0,3} інтелект|\bчатбот/],
 language:['Language models','ai',/language model|natural language processing|\bnlp\b|\bllms?\b|мовн.{0,3} модел|обробк.{0,2} природн.{0,3} мов/],
 stats:['Statistics','data',/statisti|regression|hypothesis testing|confidence interval|estimators?|bayesian|статист|регресі|байєс/],
 causal:['Causal inference','data',/causal inference|causality|instrumental variables|difference in differences|randomi[zs]ed experiment|a b testing|каузальн|причинно наслідк/],
 signal:['Signal processing','data',/signal processing|digital filter|fourier transform|frequency domain|обробк.{0,2} сигнал|перетворенн.{0,2} фур є/],
 series:['Time series','data',/time series|forecasting|autoregressive|\barima\b|часов.{0,3} ряд|прогнозуван/],
 analytics:['Data analysis','data',/analytics|data analysis|data science|data visualization|data mining|data driven|аналіз даних|аналітик|візуалізаці.{0,2} даних/],
 engineering:['Data engineering','data',/data engineering|data pipeline|databas|big data|data warehouse|\bsql\b|баз.{0,2} даних|великих даних|інженері.{0,2} даних/],
 research:['Research methods','data',/research methods|research design|quantitative method|survey design|experimental design|метод.{0,3} досліджен|дизайн досліджен/],
 finance:['Financial markets','econ',/financ|trading|asset pricing|equity|derivative securities|investment|portfolio|фінанс|інвестиці|ринк.{0,3} капітал/],
 risk:['Risk and insurance','econ',/risk management|actuari|insurance|portfolio theory|risk measures?|risk and return|страхуван|актуарн|управління ризик/],
 economics:['Economics','econ',/economic|microecon|macroecon|inflation|економі|макроекон|мікроекон/],
 econometrics:['Econometrics','econ',/econometri|panel data|економетр|панельн.{0,3} дан/],
 games:['Game theory','econ',/game theory|nash equilibrium|strategic interaction|mechanism design|теорі.{0,2} ігор|рівноваг.{0,3} неш/],
 management:['Management','business',/management|leadership|strategic planning|organizational behavior|менеджмент|лідерств|управління команд/],
 products:['Product development','business',/product (?:management|analytics|design|development)|startup|entrepreneur|продуктов.{0,3} аналітик|стартап|підприємниц/],
 marketing:['Marketing','business',/marketing|advertis|branding|consumer behavio|маркетинг|реклам|брендинг|поведінк.{0,2} споживач/],
 accounting:['Accounting','business',/accounting|financial reporting|bookkeeping|бухгалтер|фінансов.{0,3} звітн/],
 design:['Human-centered design','arts',/user (?:experience|research|interface)|ux design|design thinking|досвід користувач|дизайн мислен/],
 psychology:['Psychology','psy',/psycholog|mental health|motivation theory|психолог|психічн.{0,3} здоров/],
 cognition:['Cognition and behavior','psy',/cogniti|behavio[u]?ral|decision making|perception|когнітив|поведінков|сприйнятт/],
 policy:['Public policy','policy',/public policy|публічн.{0,3} політик|public administration|governance|державн.{0,3} політик|публічн.{0,3} управлін/],
 society:['Society and politics','policy',/politic|sociolog|democracy|geopolitic|соціолог|політичн|демократі/],
 diplomacy:['International relations','policy',/diplom|international relations|european integration|foreign policy|міжнародн.{0,3} відносин|дипломат|євроінтеграц/],
 urban:['Urban studies','policy',/urban|geospatial|spatial data|урбаніст|міськ.{0,3} плануван/],
 law:['Law and regulation','law',/\blaw\b|legal|constitution|regulat(?:ion|ory)|право|правнич|юридич/],
 security:['Cybersecurity','sec',/cyber|network security|інформаційн.{0,3} безпек|information security|data protection|кібер|інформаційн.{0,3} безпек|захист даних/],
 physics:['Physics','science',/mechanic|physics|electromagnet|quantum|механік|фізик|квантов/],
 biology:['Life sciences','science',/biolog|neuroscien|genetic|біолог|нейронаук|генетик/],
 environment:['Environment','science',/climate|sustainab|ecology|environmental|клімат|екологі|довкілл/],
 history:['History','arts',/history|historical|історі/],
 writing:['Writing and language','arts',/writing|rhetoric|english|literature|переклад|письмо|риторик|літератур/],
 ethics:['Philosophy and ethics','arts',/ethics|philosoph|етик[аиу]|філософ/],
 media:['Media and communication','arts',/propaganda|disinformation|mass media|media studies|journalism|пропаганд|медіа|комунікаці/],
 education:['Education','arts',/education policy|teaching|pedagogy|педагогік|викладанн/],
 culture:['Arts and culture','arts',/cultural|cinema|visual art|culture|film studies|культур|кінематограф|мистецтв/]
};

const subjectKey=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/&(?:amp;)?/g,' and ').replace(/[’'ʼ]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const isArea=t=>typeof t==='string'&&Object.hasOwn(areas,t);
function detectAreas(text,syllabus=false){
 if(typeof text!=='string')return [];
 let src=text.slice(0,60000).replace(/https?:\/\/\S+|\S+@\S+|<[^>]{1,200}>/gi,' ');
 if(syllabus){
  // Prefer learning content to recurring administrative language in syllabus templates.
  const chunks=src.split(/\r?\n/),selected=[];
  let skip=false;
  for(const raw of chunks){
   const line=raw.trim();
   if(/^(?:\d+\s*)?(?:course aims|background|course description|course overview|overview|learning outcomes|course structure|course content|content|schedule|course topics|topics|syllabus|week\s?\d|lecture \d|результати навчання|зміст|мета|опис курс|теми|програма дисципліни)/i.test(line))skip=false;
   if(/^(?:\d+\s*)?(?:prerequisit|dependent courses|contact|grading|course faculty|assessment|attendance|academic (?:integrity|honesty)|(?:generative )?ai policy|policy on|use of (?:generative )?(?:ai|artificial intelligence)|академічн.{1,3} доброчесн|передумов|оцінювання|політика курсу)/i.test(line)&&line.length<220){skip=true;continue}
   if(!skip&&!/plagiari|academic (?:integrity|honesty)|ai tools|chatgpt|office hours|class hours|course language|e mail|e-mail|course format|all students must|must attend|штучного інтелекту заборонено|доброчесн|академічн.{0,3} плагіат/i.test(line))selected.push(line);
  }
  src=selected.join(' ');
 }
 const clean=subjectKey(src).replace(/\blinear algebra\b/g,'linear operator').replace(/лінійн.{0,3} алгебр[а-яіїє]*/g,'матриці');
 if(!clean)return [];
 return Object.entries(areas).map(([k,[,,re]])=>[k,(clean.match(new RegExp(re.source,'g'))||[]).length])
 .filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).slice(0,syllabus?9:5).map(([k])=>k);
}
function documentTopics(row){
 if(!row||typeof row!=='object')return null;
 const getText=x=>typeof x==='string'?x:Array.isArray(x)?x.filter(v=>typeof v==='string').slice(0,50).join('\n'):'';
 for(const [source,fields] of [['syllabus',['syllabus_text','syllabusText','syllabus','learning_outcomes','course_topics']],['description',['description','description_uk','course_description','course_content']]]){
  const text=fields.map(k=>getText(row[k])).filter(Boolean).join('\n');
  if(!text)continue;
  const topics=detectAreas(text,true);
  if(topics.length)return {source,topics};
 }
 return null;
}
