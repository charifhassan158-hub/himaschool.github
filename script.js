// --- Compatibilité stockage ---
// Sur claude.ai, window.storage existe déjà (base partagée fournie par Claude).
// Sur un hébergement classique, window.storage n'existe pas : ce polyfill
// simule la même API avec localStorage, MAIS les données restent alors
// propres à chaque navigateur/appareil (pas de vraie base partagée entre élèves).
// Pour un vrai site d'école multi-élèves, il faut remplacer ce polyfill par
// de vrais appels à un backend (voir le README fourni).
if(!window.storage){
  window.storage = {
    async get(key, shared){
      const raw = localStorage.getItem(key);
      if(raw===null){ throw new Error("not found"); }
      return {key, value: raw, shared: !!shared};
    },
    async set(key, value, shared){
      localStorage.setItem(key, value);
      return {key, value, shared: !!shared};
    },
    async delete(key, shared){
      localStorage.removeItem(key);
      return {key, deleted:true, shared: !!shared};
    },
    async list(prefix, shared){
      const keys = Object.keys(localStorage).filter(k => !prefix || k.startsWith(prefix));
      return {keys, prefix, shared: !!shared};
    }
  };
}

(function(){
  const STUDENTS_KEY = "hima:students";
  const ADMIN_PASS_KEY = "hima:admin_password";
  const SETTINGS_KEY = "hima:settings";
  const DEFAULT_ADMIN_PASS = "3449821";
  const DEFAULT_SETTINGS = {
    schoolName: "HIMA SCHOOL",
    address: "Moroni, Union des Comores",
    annee: "2025 – 2026",
    trimestre: "1er Trimestre"
  };

  const seedStudents = [
    {matricule:"HIMA-2601", password:"hima2601", nom:"Abdou", prenom:"Nadia", classe:"6e",
      subjects:[["Français",14,3],["Mathématiques",12,3],["Anglais",15,2],["Histoire-Géographie",13,2],["SVT",16,2],["Physique-Chimie",11,2],["EPS",17,1],["Arts Plastiques",15,1]]},
    {matricule:"HIMA-2650", password:"hima2650", nom:"Said", prenom:"Karim", classe:"5e",
      subjects:[["Français",9,3],["Mathématiques",8,3],["Anglais",10,2],["Histoire-Géographie",11,2],["SVT",9,2],["Physique-Chimie",7,2],["EPS",14,1],["Arts Plastiques",12,1]]},
    {matricule:"HIMA-2718", password:"hima2718", nom:"Mohamed", prenom:"Fatima", classe:"4e",
      subjects:[["Français",15,3],["Mathématiques",17,3],["Anglais",14,2],["Histoire-Géographie",13,2],["SVT",15,2],["Physique-Chimie",16,2],["EPS",13,1],["Technologie",14,1]]},
    {matricule:"HIMA-2733", password:"hima2733", nom:"Ali", prenom:"Yasmine", classe:"3e",
      subjects:[["Français",11,3],["Mathématiques",9,3],["Anglais",12,2],["Histoire-Géographie",10,2],["SVT",8,2],["Physique-Chimie",9,2],["EPS",15,1],["Technologie",11,1]]},
    {matricule:"HIMA-2810", password:"hima2810", nom:"Bacar", prenom:"Ismaël", classe:"2nde",
      subjects:[["Français",13,3],["Mathématiques",14,4],["Anglais",15,2],["Histoire-Géographie",12,2],["SVT",13,2],["Physique-Chimie",15,3],["EPS",16,1]]},
    {matricule:"HIMA-2855", password:"hima2855", nom:"Halima", prenom:"Rayan", classe:"1ère",
      subjects:[["Français",8,3],["Mathématiques",10,4],["Anglais",9,2],["Histoire-Géographie",11,2],["SVT",7,2],["Physique-Chimie",8,3],["EPS",14,1]]},
    {matricule:"HIMA-2901", password:"hima2901", nom:"Djae", prenom:"Soraya", classe:"Terminale",
      subjects:[["Philosophie",15,3],["Mathématiques",16,4],["Anglais",17,2],["Histoire-Géographie",14,2],["SVT",15,2],["Physique-Chimie",16,3],["EPS",15,1]]},
    {matricule:"HIMA-2944", password:"hima2944", nom:"Toihir", prenom:"Nassim", classe:"Terminale",
      subjects:[["Philosophie",9,3],["Mathématiques",7,4],["Anglais",10,2],["Histoire-Géographie",8,2],["SVT",9,2],["Physique-Chimie",6,3],["EPS",13,1]]}
  ];

  let currentStudent = null;
  let cachedStudents = null;
  let cachedSettings = null;

  async function getSettings(){
    if(cachedSettings) return cachedSettings;
    try{
      const res = await window.storage.get(SETTINGS_KEY, true);
      cachedSettings = Object.assign({}, DEFAULT_SETTINGS, JSON.parse(res.value));
    }catch(e){
      cachedSettings = DEFAULT_SETTINGS;
      await window.storage.set(SETTINGS_KEY, JSON.stringify(cachedSettings), true);
    }
    return cachedSettings;
  }
  async function setSettings(obj){
    cachedSettings = obj;
    await window.storage.set(SETTINGS_KEY, JSON.stringify(obj), true);
  }
  function applySettingsToUI(s){
    document.getElementById("hdr-school-name").textContent = s.schoolName;
    document.getElementById("b-letterhead").textContent = s.schoolName + " — " + s.address;
    document.getElementById("footer-school-line").textContent = s.schoolName + " · " + s.address;
  }

  async function getStudents(){
    if(cachedStudents) return cachedStudents;
    try{
      const res = await window.storage.get(STUDENTS_KEY, true);
      cachedStudents = JSON.parse(res.value);
    }catch(e){
      cachedStudents = seedStudents;
      await window.storage.set(STUDENTS_KEY, JSON.stringify(cachedStudents), true);
    }
    return cachedStudents;
  }
  async function setStudents(arr){
    cachedStudents = arr;
    await window.storage.set(STUDENTS_KEY, JSON.stringify(arr), true);
  }
  async function getAdminPass(){
    try{
      const res = await window.storage.get(ADMIN_PASS_KEY, true);
      return res.value;
    }catch(e){
      await window.storage.set(ADMIN_PASS_KEY, DEFAULT_ADMIN_PASS, true);
      return DEFAULT_ADMIN_PASS;
    }
  }

  function computeAverage(subjects){
    let sumW=0, sumC=0;
    subjects.forEach(([m,note,coef])=>{ sumW += Number(note)*Number(coef); sumC += Number(coef); });
    return sumC ? (sumW/sumC) : 0;
  }
  function mentionFor(avg){
    if(avg>=16) return "Très Bien";
    if(avg>=14) return "Bien";
    if(avg>=12) return "Assez Bien";
    if(avg>=10) return "Passable";
    return null;
  }
  function initials(nom,prenom){
    return ((prenom?.[0]||"")+(nom?.[0]||"")).toUpperCase();
  }

  function show(id){
    ["view-home","view-bulletin","view-admin"].forEach(v=>{
      document.getElementById(v).classList.toggle("hidden", v!==id);
    });
    window.scrollTo({top:0,behavior:"smooth"});
  }

  function scrollToLogin(){
    document.getElementById("login-section").scrollIntoView({behavior:"smooth"});
    return false;
  }

  async function login(){
    const mat = document.getElementById("in-matricule").value.trim();
    const pass = document.getElementById("in-password").value;
    const errEl = document.getElementById("login-err");
    errEl.style.display="none";
    const students = await getStudents();
    const found = students.find(s=>s.matricule.toLowerCase()===mat.toLowerCase() && s.password===pass);
    if(!found){
      errEl.style.display="block";
      return;
    }
    currentStudent = found;
    const settings = await getSettings();
    renderBulletin(found, settings);
    show("view-bulletin");
  }

  function logout(){
    currentStudent=null;
    document.getElementById("in-matricule").value="";
    document.getElementById("in-password").value="";
    show("view-home");
  }

  function goHome(){ show("view-home"); return false; }
  function goAdmin(){ show("view-admin"); return false; }

  function renderBulletin(s, settings){
    const avg = computeAverage(s.subjects);
    const passed = avg>=10;
    document.getElementById("bh-prenom").textContent = s.prenom;
    document.getElementById("b-annee").textContent = settings.annee;
    document.getElementById("b-trimestre").textContent = settings.trimestre;
    document.getElementById("b-avatar").textContent = initials(s.nom,s.prenom);
    document.getElementById("b-nom").textContent = s.nom;
    document.getElementById("b-prenom").textContent = s.prenom;
    document.getElementById("b-classe").textContent = s.classe;
    document.getElementById("b-matricule").textContent = s.matricule;
    document.getElementById("b-moyenne").textContent = avg.toFixed(2)+" /20";

    const tbody = document.getElementById("b-subjects");
    tbody.innerHTML = s.subjects.map(([m,note,coef])=>
      `<tr><td>${m}</td><td class="num">${note}</td><td class="num">${coef}</td></tr>`
    ).join("");

    const mention = mentionFor(avg);
    const mentionEl = document.getElementById("b-mention");
    mentionEl.textContent = mention ? "Mention : "+mention : "Encouragements";

    const stampZone = document.getElementById("b-stamp");
    const encEl = document.getElementById("b-encouragement");
    stampZone.innerHTML="";
    if(passed){
      const label = s.classe==="Terminale" ? "Admis(e)" : "Admis(e) — classe supérieure";
      stampZone.innerHTML = `<div class="stamp pass">${label}</div>`;
      encEl.textContent = `Félicitations ${s.prenom} ! Un travail sérieux qui porte ses fruits — continuez ainsi.`;
      setTimeout(()=>launchConfetti(), 350);
    } else {
      stampZone.innerHTML = `<div class="stamp retry">À consolider</div>`;
      encEl.textContent = `${s.prenom}, ce trimestre n'est qu'une étape. Avec un peu plus de régularité, la progression sera au rendez-vous.`;
    }
  }

  async function downloadPDF(){
    if(!currentStudent) return;
    const s = currentStudent;
    const settings = await getSettings();
    const avg = computeAverage(s.subjects);
    const passed = avg>=10;
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({unit:"pt",format:"a4"});
    const pageW = doc.internal.pageSize.getWidth();

    // Letterhead
    doc.setFillColor(20,28,51);
    doc.rect(0,0,pageW,70,"F");
    doc.setFillColor(201,162,39);
    doc.rect(0,70,pageW,3,"F");
    doc.setTextColor(255,255,255);
    doc.setFont("helvetica","bold");
    doc.setFontSize(16);
    doc.text(settings.schoolName, 40, 34);
    doc.setFontSize(9);
    doc.setFont("helvetica","normal");
    doc.setTextColor(231,200,104);
    doc.text("Excellence · Discipline · Réussite — " + settings.address, 40, 50);

    doc.setTextColor(20,20,20);
    doc.setFont("helvetica","bold");
    doc.setFontSize(18);
    doc.text("BULLETIN DE NOTES", pageW/2, 105, {align:"center"});
    doc.setFont("helvetica","normal");
    doc.setFontSize(10);
    doc.setTextColor(90,90,90);
    doc.text(settings.trimestre + " — Année scolaire " + settings.annee, pageW/2, 122, {align:"center"});

    doc.setDrawColor(220,210,180);
    doc.line(40,140,pageW-40,140);

    doc.setFontSize(11);
    doc.setTextColor(20,20,20);
    const infoY = 162;
    doc.setFont("helvetica","bold"); doc.text("Nom :", 40, infoY);
    doc.setFont("helvetica","normal"); doc.text(s.nom, 90, infoY);
    doc.setFont("helvetica","bold"); doc.text("Prénom :", 300, infoY);
    doc.setFont("helvetica","normal"); doc.text(s.prenom, 360, infoY);

    doc.setFont("helvetica","bold"); doc.text("Classe :", 40, infoY+20);
    doc.setFont("helvetica","normal"); doc.text(s.classe, 90, infoY+20);
    doc.setFont("helvetica","bold"); doc.text("Matricule :", 300, infoY+20);
    doc.setFont("helvetica","normal"); doc.text(s.matricule, 360, infoY+20);

    doc.autoTable({
      startY: infoY+40,
      head:[["Matière","Note /20","Coefficient"]],
      body: s.subjects.map(([m,note,coef])=>[m,String(note),String(coef)]),
      styles:{font:"helvetica",fontSize:10,cellPadding:7},
      headStyles:{fillColor:[20,28,51],textColor:[255,255,255]},
      alternateRowStyles:{fillColor:[248,244,233]},
      margin:{left:40,right:40}
    });

    const afterTableY = doc.lastAutoTable.finalY + 30;
    doc.setFont("helvetica","bold");
    doc.setFontSize(13);
    doc.text("Moyenne générale : "+avg.toFixed(2)+" /20", 40, afterTableY);
    const mention = mentionFor(avg);
    doc.setFont("helvetica","normal");
    doc.setFontSize(11);
    doc.text(mention?("Mention : "+mention):"Encouragements de l'équipe pédagogique", 40, afterTableY+18);

    doc.setFont("helvetica","bold");
    doc.setFontSize(14);
    if(passed){
      doc.setTextColor(30,107,69);
      doc.text(s.classe==="Terminale" ? "DÉCISION : ADMIS(E)" : "DÉCISION : ADMIS(E) EN CLASSE SUPÉRIEURE", 40, afterTableY+42);
    } else {
      doc.setTextColor(168,89,30);
      doc.text("DÉCISION : À CONSOLIDER — TRAVAIL À POURSUIVRE", 40, afterTableY+42);
    }

    doc.setTextColor(120,120,120);
    doc.setFont("helvetica","normal");
    doc.setFontSize(9);
    doc.text("Document généré via l'espace élève " + settings.schoolName + ". Signature et cachet de l'établissement requis pour validation officielle.", 40, afterTableY+70);

    doc.save(`Bulletin_${s.matricule}_${s.nom}.pdf`);
  }

  function launchConfetti(){
    const canvas = document.getElementById("confetti-canvas");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext("2d");
    const colors = ["#C9A227","#E7C868","#1E6B45","#141C33","#FBF9F3"];
    const pieces = Array.from({length:90}).map(()=>({
      x: Math.random()*canvas.width,
      y: -20 - Math.random()*canvas.height*0.3,
      w: 6+Math.random()*6,
      h: 8+Math.random()*10,
      vy: 2+Math.random()*3,
      vx: -1.5+Math.random()*3,
      rot: Math.random()*360,
      vr: -6+Math.random()*12,
      color: colors[Math.floor(Math.random()*colors.length)]
    }));
    let frame=0;
    const maxFrames=220;
    function tick(){
      frame++;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      pieces.forEach(p=>{
        p.x+=p.vx; p.y+=p.vy; p.rot+=p.vr;
        ctx.save();
        ctx.translate(p.x,p.y);
        ctx.rotate(p.rot*Math.PI/180);
        ctx.fillStyle=p.color;
        ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h);
        ctx.restore();
      });
      if(frame<maxFrames){
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0,0,canvas.width,canvas.height);
      }
    }
    tick();
  }

  // ---------------- ADMIN ----------------
  let isAdmin=false;

  async function adminLogin(){
    const val = document.getElementById("admin-pass").value;
    const real = await getAdminPass();
    const errEl = document.getElementById("admin-err");
    if(val===real){
      isAdmin=true;
      document.getElementById("admin-login-box").classList.add("hidden");
      document.getElementById("admin-panel").classList.remove("hidden");
      resetForm();
      await refreshAdminList();
      const settings = await getSettings();
      document.getElementById("s-school-name").value = settings.schoolName;
      document.getElementById("s-address").value = settings.address;
      document.getElementById("s-annee").value = settings.annee;
      document.getElementById("s-trimestre").value = settings.trimestre;
    } else {
      errEl.style.display="block";
    }
  }

  async function saveSettings(){
    const obj = {
      schoolName: document.getElementById("s-school-name").value.trim() || DEFAULT_SETTINGS.schoolName,
      address: document.getElementById("s-address").value.trim() || DEFAULT_SETTINGS.address,
      annee: document.getElementById("s-annee").value.trim() || DEFAULT_SETTINGS.annee,
      trimestre: document.getElementById("s-trimestre").value.trim() || DEFAULT_SETTINGS.trimestre
    };
    await setSettings(obj);
    applySettingsToUI(obj);
    flashBanner("Paramètres enregistrés.");
  }

  async function changeAdminPass(){
    const np = document.getElementById("new-admin-pass").value.trim();
    if(!np){return;}
    await window.storage.set(ADMIN_PASS_KEY, np, true);
    flashBanner("Mot de passe administrateur mis à jour.");
    document.getElementById("new-admin-pass").value="";
  }

  function flashBanner(msg){
    const b = document.getElementById("admin-banner-ok");
    b.textContent = msg;
    b.style.display="block";
    setTimeout(()=>{b.style.display="none";},2500);
  }

  async function refreshAdminList(){
    const students = await getStudents();
    document.getElementById("admin-count").textContent = students.length;
    const tbody = document.getElementById("admin-student-list");
    tbody.innerHTML = students.map(s=>{
      const avg = computeAverage(s.subjects).toFixed(2);
      return `<tr>
        <td class="mono">${s.matricule}</td><td>${s.nom}</td><td>${s.prenom}</td><td>${s.classe}</td><td>${avg}</td>
        <td>
          <button onclick="HIMA.editStudent('${s.matricule}')">Modifier</button>
          <button class="del" onclick="HIMA.deleteStudent('${s.matricule}')">Supprimer</button>
        </td>
      </tr>`;
    }).join("");
  }

  function addSubjectRow(vals){
    const wrap = document.getElementById("f-subjects");
    const row = document.createElement("div");
    row.className="subj-row";
    row.innerHTML = `
      <input placeholder="Matière" class="s-name" value="${vals?vals[0]:''}"/>
      <input placeholder="Note /20" type="number" min="0" max="20" class="s-note" value="${vals?vals[1]:''}"/>
      <input placeholder="Coef." type="number" min="1" class="s-coef" value="${vals?vals[2]:1}"/>
      <button class="small-btn danger" type="button" onclick="this.parentElement.remove()">✕</button>
    `;
    wrap.appendChild(row);
  }

  function resetForm(){
    document.getElementById("admin-form-title").textContent="Ajouter un élève";
    document.getElementById("f-original-matricule").value="";
    document.getElementById("f-matricule").value="";
    document.getElementById("f-password").value="";
    document.getElementById("f-nom").value="";
    document.getElementById("f-prenom").value="";
    document.getElementById("f-classe").value="6e";
    document.getElementById("f-subjects").innerHTML="";
    ["Français","Mathématiques","Anglais"].forEach(m=>addSubjectRow([m,"",2]));
  }

  async function editStudent(matricule){
    const students = await getStudents();
    const s = students.find(x=>x.matricule===matricule);
    if(!s) return;
    document.getElementById("admin-form-title").textContent="Modifier l'élève";
    document.getElementById("f-original-matricule").value = s.matricule;
    document.getElementById("f-matricule").value = s.matricule;
    document.getElementById("f-password").value = s.password;
    document.getElementById("f-nom").value = s.nom;
    document.getElementById("f-prenom").value = s.prenom;
    document.getElementById("f-classe").value = s.classe;
    document.getElementById("f-subjects").innerHTML="";
    s.subjects.forEach(v=>addSubjectRow(v));
    document.getElementById("admin-panel").scrollIntoView({behavior:"smooth"});
  }

  async function deleteStudent(matricule){
    if(!confirm("Supprimer cet élève ?")) return;
    let students = await getStudents();
    students = students.filter(s=>s.matricule!==matricule);
    await setStudents(students);
    flashBanner("Élève supprimé.");
    await refreshAdminList();
  }

  async function saveStudent(){
    const orig = document.getElementById("f-original-matricule").value;
    const matricule = document.getElementById("f-matricule").value.trim();
    const password = document.getElementById("f-password").value.trim();
    const nom = document.getElementById("f-nom").value.trim();
    const prenom = document.getElementById("f-prenom").value.trim();
    const classe = document.getElementById("f-classe").value;
    if(!matricule || !password || !nom || !prenom){
      alert("Merci de remplir le matricule, le mot de passe, le nom et le prénom.");
      return;
    }
    const subjectRows = Array.from(document.querySelectorAll("#f-subjects .subj-row")).map(row=>{
      const name = row.querySelector(".s-name").value.trim();
      const note = Number(row.querySelector(".s-note").value);
      const coef = Number(row.querySelector(".s-coef").value)||1;
      return [name,note,coef];
    }).filter(r=>r[0]);

    let students = await getStudents();
    if(orig){
      students = students.filter(s=>s.matricule!==orig);
    } else if(students.some(s=>s.matricule===matricule)){
      alert("Ce matricule existe déjà.");
      return;
    }
    students.push({matricule,password,nom,prenom,classe,subjects:subjectRows});
    await setStudents(students);
    flashBanner("Élève enregistré.");
    resetForm();
    await refreshAdminList();
  }

  window.HIMA = {
    scrollToLogin, login, logout, goHome, goAdmin,
    downloadPDF, adminLogin, changeAdminPass, saveSettings,
    addSubjectRow, resetForm, editStudent, deleteStudent, saveStudent
  };

  // init
  getStudents();
  getSettings().then(applySettingsToUI);

})();
