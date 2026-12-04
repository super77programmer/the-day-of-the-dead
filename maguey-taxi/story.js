export const LANGUAGES = {
  en:{label:'English', tag:'en-US', direction:'ltr', dispatch:'Dispatch', open:'The first call', curb:'At the curb', close:'End of the line', next:'Next', skip:'Skip scene', done:'Continue', stages:['Pickup','En route','Drop-off']},
  es:{label:'Español', tag:'es-MX', direction:'ltr', dispatch:'Central', open:'El primer servicio', curb:'En la banqueta', close:'Fin del turno', next:'Siguiente', skip:'Omitir escena', done:'Continuar', stages:['Recogida','En camino','Llegada']},
  ar:{label:'العربية', tag:'ar-EG', direction:'rtl', dispatch:'غرفة العمليات', open:'أول مشوار', curb:'على الرصيف', close:'آخر الوردية', next:'التالي', skip:'تخطّي المشهد', done:'متابعة', stages:['الركوب','في الطريق','الوصول']},
};

const localizedFares = {
  es:{
    Lupita:['La vendedora de flores','En el mercado me pidieron seis ramos más. Mi espalda me pidió un taxi.','En ese puesto azul venden el mejor atole del pueblo.','Toma un cempasúchil para tu tablero. Gracias.',[
      'Son seis ramos con cuatro flores cada uno. ¿Cuántas flores son?','A una docena le quitas cinco flores. ¿Cuántas quedan?','Tres ramos a ocho pesos cada uno. ¿Cuánto es?']],
    Mateo:['Velas para el patio','Mi tía ya puso la vajilla buena. Nomás nos faltan estas velas.','Frena suave, porfa. Acomodé las cajas a la carrera.','Desde aquí se ve el patio. Ya me deben de estar esperando.',[
      'Tengo 18 velas en tres cajas iguales. ¿Cuántas hay por caja?','Cuatro mesas con cinco velas cada una. ¿Cuántas velas son?','Encendemos 9 de 21 velas. ¿Cuántas quedan?']],
    Inés:['El último viaje al mirador','Mi papá y yo veníamos a ver los faroles desde el cerro. ¿Me llevas?','Van a cerrar la avenida por la procesión. Podemos darle la vuelta a la cuadra.','Mira nada más, se ve todo el pueblo. Quédate tantito si quieres.',[
      'Cuatro faroles duran 15 minutos cada uno. ¿Cuántos minutos suman?','La mitad de 26 personas ya llegaron. ¿Cuántas son?','Hay dos escalones en cada uno de siete descansos. ¿Cuántos son en total?']],
    Maribel:['El último ferry','Mi papá se quedó por el faro cuando salió el último ferry. Aguas con los carritos del muelle.','Esa luz todavía se alcanza a ver desde las islas de afuera.','Ahí está, agitando la chamarra.',[
      'El viaje tarda 18 minutos de ida y lo mismo de vuelta. ¿Cuánto tarda en total?','Hay siete lanchas amarradas y se van tres. ¿Cuántas quedan?','Cuatro boletos a 12 pesos cada uno. ¿Cuánto es?']],
    Gabriel:['Una caja de limones','Le prometí al mercado una caja de limones. A ver si esta vez llegan todos en la caja.','Deja libres los espacios de carga. Los camiones de pescado acaban tarde.','Perfecto. Nadie quiere jugo de limón en los asientos.',[
      'Cinco bolsas con seis limones cada una. ¿Cuántos limones son?','Había 24 limones. Se rodaron ocho. ¿Cuántos quedan?','Si repartes 21 pesos entre tres personas, ¿cuánto le toca a cada una?']],
    Alma:['La guardia de noche','Me toca relevar a mi hermano en el muelle sur. Seguro ya se durmió en la entrada.','Por acá adentro del puerto el agua está bien tranquila.','Gracias. Le voy a poner agua para el café.',[
      'Una guardia dura seis horas. Ya pasó la mitad. ¿Cuántas faltan?','Hay 12 luces en cada uno de dos muelles. ¿Cuántas luces hay?','Son las 22:40. ¿Cuántos minutos faltan para las 23:00?']],
    Elena:['Agave azul','En el vivero me apartaron tres agaves chiquitos para la entrada. Los llevo en las piernas.','Esas pencas azules tardan años en ponerse así de altas.','Gracias. Quédate con el cambio para el regreso.',[
      'Hay tres filas con ocho plantas en cada una. ¿Cuántas plantas hay?','Sembré 11 ayer y nueve hoy. ¿Cuántas van?','Cuatro macetas a 15 pesos cada una. ¿Cuánto cuestan?']],
    Julián:['Harina para el horno','Se nos acabó la harina en la panadería. En el molino viejo consigo un costal.','En el molino todavía abren temprano, hasta esta semana.','Cuando vuelva, le llevo algo calientito a la gente de la central.',[
      'Dos costales pesan 9 kilos cada uno. ¿Cuánto pesan juntos?','Sacas siete kilos de un costal de 23. ¿Cuántos quedan?','Seis panes repartidos entre dos mesas. ¿Cuántos le tocan a cada mesa?']],
    Celia:['Cerrar el portón','Mi perro no se duerme hasta que cierro el portón. Para los horarios es mejor que yo.','Por acá sabes quién viene con solo ver los faros.','Ahí está. Ahorita lo vas a oír.',[
      'Hay cuatro portones con tres bisagras cada uno. ¿Cuántas bisagras hay?','El tanque tiene 45 litros y se usan 15. ¿Cuántos quedan?','A dos perros les das siete galletas a cada uno. ¿Cuántas diste?']],
    Irene:['El telescopio de la noche','Dejé mi libreta en el observatorio. Por la sierra llegamos antes.','Con la luna así de brillante, hoy no se ven las estrellas más tenues.','Ahí está prendida la luz del cuidador. Gracias.',[
      'Hay tres grupos de nueve visitantes. ¿Cuántos son?','Si le quitas seis a una docena, ¿cuántos quedan?','¿Cuánto es el doble de 17 grados?']],
    Damián:['Chocolate caliente','Le llevo un termo a la gente del mirador. Ojalá llegue con la tapa en su lugar.','Antes subían caminando desde el pueblo. Todo el camino.','Gracias. Les va a dar gusto que todavía esté caliente.',[
      'Cuatro tazas llevan dos cucharadas cada una. ¿Cuántas cucharadas son?','Hay 900 mililitros y sirves 300. ¿Cuántos quedan?','Cinco personas comparten 20 galletas. ¿Cuántas tocan por persona?']],
    Nadia:['Correo en el pinar','Traigo el correo para la caseta del bosque. Siempre dejan prendida la luz de afuera.','Pasando la curva ya se deben de ver las luces del pueblo.','Aquí es. Que pases buena noche allá abajo.',[
      'Seis paquetes con tres cartas cada uno. ¿Cuántas cartas son?','Hay diez cartas y catorce postales. ¿Cuántas piezas son?','Ya entregué siete de 19 sobres. ¿Cuántos me quedan?']],
  },
  ar:{
    Lupita:['بياعة الورد','السوق طلب مني ست باقات كمان. ضهري هو اللي طلب التاكسي.','أحلى مشروب أتولي في البلد عند الكشك الأزرق ده.','خد وردة من دي حطها على التابلوه. شكراً.',[
      'ست باقات، في كل باقة أربع وردات. كام وردة كده؟','لو شلنا خمس وردات من دستة، هيفضل كام؟','تلات باقات، الباقة بتمانية بيزو. الحساب كام؟']],
    Mateo:['شمع للفناء','خالتي طلعت الطقم الغالي. ناقصنا الشمع ده بس.','بالراحة على الفرامل لو سمحت. رصيت العلب على السريع.','شايف الفناء من هنا؟ زمانهم مستنييني.',[
      'عندي تمنتاشر شمعة في تلات علب متساوية. كام في كل علبة؟','أربع ترابيزات، على كل واحدة خمس شمعات. المجموع كام؟','هنولع تسع شمعات من واحد وعشرين. هيفضل كام؟']],
    Inés:['آخر مشوار للمطل','أبويا وأنا كنا بنطلع التل نتفرج على الفوانيس. توصلني هناك؟','هيقفلوا الشارع الرئيسي عشان الموكب. ممكن نلف من الشارع اللي وراه.','بص، البلد كلها باينة من هنا. خليك شوية لو حابب.',[
      'أربع فوانيس، كل واحد بينور ربع ساعة. مجموع الدقايق كام؟','نص ستة وعشرين شخص وصلوا. كام واحد وصل؟','سلم فيه سبع بسطات، وكل بسطة عندها درجتين. المجموع كام درجة؟']],
    Maribel:['آخر عبّارة','أبويا لسه عند الفنار بعد ما آخر عبّارة مشيت. خد بالك من العربيات الصغيرة على الرصيف.','نور الفنار ده لسه بيتشاف من الجزر البعيدة.','أهو، شايفه بيلوّح بالجاكيت.',[
      'العبّارة بتاخد تمنتاشر دقيقة رايح ونفس الوقت راجع. المجموع كام؟','سبع مراكب مربوطة، تلاتة مشيوا. فاضل كام؟','أربع تذاكر، التذكرة باثناشر بيزو. الحساب كام؟']],
    Gabriel:['صندوق ليمون','واعد سوق السمك بصندوق ليمون. يا رب المرة دي الليمون يوصل جوه الصندوق.','سيب أماكن التحميل فاضية. عربيات السمك بتخلص متأخر.','تمام كده. محدش عايز عصير ليمون على الكراسي.',[
      'خمس أكياس، كل كيس فيه ست ليمونات. كام ليمونة؟','كان فيه أربعة وعشرين ليمونة، تمنية اتدحرجوا. فاضل كام؟','لو قسمنا واحد وعشرين بيزو على تلاتة، نصيب الواحد كام؟']],
    Alma:['وردية المينا','ورايا وردية على الرصيف الجنوبي. أخويا غالباً نام عند البوابة.','الميّه هادية أوي هنا جوه المينا.','شكراً. هحط له الميّه على النار.',[
      'الوردية ست ساعات وعدّى نصها. فاضل كام ساعة؟','على كل رصيف اثناشر لمبة، وفيه رصيفين. كام لمبة؟','الساعة عشرة وأربعين بالليل. فاضل كام دقيقة على حداشر؟']],
    Elena:['الأغاف الأزرق','المشتل حجز لي تلات شتلات أغاف عند الباب. هشيلهم على رجلي.','الورق الأزرق ده بياخد سنين لحد ما يطول كده.','شكراً، خليك في الباقي عشان مشوار الرجوع.',[
      'تلات صفوف، في كل صف تمن شتلات. المجموع كام؟','زرعت حداشر امبارح وتسعة النهارده. زرعت كام؟','أربع قصاري، الواحدة بخمستاشر بيزو. الحساب كام؟']],
    Julián:['دقيق للفرن','الدقيق خلص من المخبز. هجيب شوال من الطاحونة القديمة.','الطاحونة لسه بتفتح بدري، حتى الأسبوع ده.','وأنا راجع هجيب حاجة سخنة لناس غرفة العمليات.',[
      'شوالين، الواحد تسعة كيلو. الاتنين وزنهم كام؟','لو خدنا سبعة كيلو من شوال وزنه تلاتة وعشرين، يتبقى كام؟','ست أرغفة هيتقسموا على ترابيزتين بالتساوي. كام رغيف لكل ترابيزة؟']],
    Celia:['قفل البوابة','كلبي مش بينام غير لما أقفل البوابة. حافظ المواعيد أحسن مني.','هنا الناس بتعرف مين جاي من نور كشافات عربيته.','أهو. هتسمعه دلوقتي.',[
      'أربع بوابات، كل بوابة فيها تلات مفصلات. كام مفصلة؟','الخزان فيه خمسة وأربعين لتر واستخدمنا خمستاشر. باقي كام؟','كلبين، كل واحد خد سبع بسكوتات. أديتهم كام؟']],
    Irene:['تلسكوب المساء','نسيت الكشكول في المرصد. طريق الجبل أسرع.','القمر منوّر أوي الليلة، النجوم الخفيفة مش هتبان.','شايفة نور أوضة الحارس. شكراً.',[
      'تلات مجموعات، كل مجموعة فيها تسع زوار. كام زائر في المجموع؟','لو شلنا ستة من دستة، يتبقى كام؟','ضعف سبعتاشر درجة يساوي كام درجة؟']],
    Damián:['شوكولاتة سخنة','معايا ترمس للناس اللي فوق عند المطل. يا رب يوصل والغطا لسه راكب.','زمان كانوا بيطلعوا من البلد كلها مشي.','شكراً. هيفرحوا إنها لسه سخنة.',[
      'أربع كوبيات، كل واحدة محتاجة معلقتين. كام معلقة؟','الترمس فيه تسعمية مللي، صبينا تلتمية. فاضل كام؟','خمس أشخاص هيقسموا عشرين بسكوتة. كام لكل واحد؟']],
    Nadia:['بريد غابة الصنوبر','معايا البريد لنقطة الحراسة في الغابة. دايماً بيسيبوا نور الباب منوّر.','بعد الملف ده هنشوف أنوار البلد تحت.','هو ده المكان. ليلة سعيدة وانت نازل.',[
      'ست حزم، في كل واحدة تلات جوابات. كام جواب؟','عشر جوابات وأربعتاشر كارت. المجموع كام؟','سلّمت سبع ظروف من تسعتاشر. فاضل كام؟']],
  },
};

const calls={
  en:{
    centro:'The avenue is still open. Pick up the flower seller at the plaza before the procession comes through.',
    puerto:'One passenger is waiting by the fish market. Take the waterfront and leave room for the loading carts.',
    valle:'Your first pickup is at the hacienda. Take the farm road past the fields. Elena will be waiting by the curb.',
    sierra:'The observatory caretaker is still there. Pick up Irene by the ridge road before they lock the gate.',
    ready:'I’m on my way. I’ll call in when the passenger is aboard.',
    curb:'Good evening. Hop in. I’ll take it easy around the corners.',
    finished:'All three fares are in. Park wherever it’s quiet. I’ll take it from here.',
    signoff:'Meter’s off. See you tomorrow.',
  },
  es:{
    centro:'La avenida sigue abierta. Recoge a la señora de las flores en la plaza antes de que pase la procesión.',
    puerto:'Hay una pasajera esperando en la lonja. Vete por el malecón y déjales espacio a los carritos de carga.',
    valle:'Tu primer servicio es en la hacienda. Pasa por los campos. Elena te espera en la banqueta.',
    sierra:'El cuidador del observatorio todavía está ahí. Recoge a Irene en el camino de la sierra antes de que cierren el portón.',
    ready:'Ya voy. Te aviso en cuanto suba el pasajero.',
    curb:'Buenas noches. Súbete. Voy a tomar las curvas con calma.',
    finished:'Ya quedaron registrados los tres viajes. Estaciónate donde esté tranquilo. Yo me encargo de lo demás.',
    signoff:'Taxímetro apagado. Nos vemos mañana.',
  },
  ar:{
    centro:'الشارع الرئيسي لسه مفتوح. خد بياعة الورد من الميدان قبل ما الموكب يعدّي.',
    puerto:'في راكبة مستنياك عند سوق السمك. امشي على الكورنيش وسيب مساحة لعربيات التحميل.',
    valle:'أول مشوار من المزرعة الكبيرة. عدّي من جنب الزرع. إلينا مستنياك على الرصيف.',
    sierra:'حارس المرصد لسه هناك. خد إيريني من طريق الجبل قبل ما يقفلوا البوابة.',
    ready:'أنا في الطريق. هبلغك أول ما الراكب يركب.',
    curb:'مساء الخير. اتفضل، هنمشي على مهِلنا في الملفات.',
    finished:'التلات مشاوير اتسجلوا. اركن في حتة هادية وأنا هكمّل من هنا.',
    signoff:'العداد اتقفل. أشوفك بكرة.',
  },
};

const PHASE = {board:1, midway:2, goodbye:3};
export const fareTitle=(job,language)=>localizedFares[language]?.[job.person]?.[0]??job.name;
export const fareLine=(job,phase,language)=>localizedFares[language]?.[job.person]?.[PHASE[phase]]??job[phase];
export const fareQuestion=(job,phase,language)=>localizedFares[language]?.[job.person]?.[4][phase]??job.questions[phase].text;

export function storyBeats(kind, language, district, driver, job) {
  const script=calls[language], lang=LANGUAGES[language];
  const dispatch=(text,shot)=>({speaker:lang.dispatch,text,shot,role:'dispatch'});
  const driverLine=(text,shot)=>({speaker:driver.name,text,shot,role:'driver'});
  if(kind==='open')return [dispatch(script[district.id],'wide'),driverLine(script.ready,'cab')];
  if(kind==='curb')return [
    {speaker:job.person,text:fareLine(job,'board',language),shot:'curb',role:'passenger'},
    driverLine(script.curb,'cab'),
  ];
  return [dispatch(script.finished,'wide'),driverLine(script.signoff,'departure')];
}

export class StoryVoice {
  constructor(onSpeaking) {
    this.system=window.speechSynthesis;
    this.onSpeaking=onSpeaking;
    this.current=null;
  }
  stop() {
    if(this.current) {
      this.current=null;
      this.system?.cancel();
    }
    this.onSpeaking(false);
  }
  say(beat,language) {
    this.stop();
    if(!this.system||typeof SpeechSynthesisUtterance==='undefined')return;
    const tag=LANGUAGES[language].tag;
    const utterance=new SpeechSynthesisUtterance(beat.text);
    const matching=this.system.getVoices().filter(voice=>voice.lang.toLowerCase().split('-')[0]===language);
    const exact=matching.filter(voice=>voice.lang.toLowerCase()===tag.toLowerCase());
    const voices=exact.length?exact:matching;
    const index=beat.role==='dispatch'?0:beat.role==='driver'?1:
      Array.from(beat.speaker).reduce((sum,ch)=>sum+ch.codePointAt(0),0);
    if(voices.length)utterance.voice=voices[index%voices.length];
    utterance.lang=utterance.voice?.lang??tag;
    utterance.rate=beat.role==='dispatch'?.94:beat.role==='driver'?.98:.96;
    utterance.pitch=beat.role==='dispatch'?.92:beat.role==='driver'?1.02:1+(index%5-2)*.043;
    utterance.volume=.92;
    utterance.onstart=()=>{if(this.current===utterance)this.onSpeaking(true);};
    const finish=()=>{
      if(this.current!==utterance)return;
      this.current=null;
      this.onSpeaking(false);
    };
    utterance.onend=finish;
    utterance.onerror=finish;
    this.current=utterance;
    this.system.speak(utterance);
  }
}
