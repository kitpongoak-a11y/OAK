import { useState, useMemo } from "react";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

const fmt = (n) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB", maximumFractionDigits: 0 }).format(n);
const fmtN = (n) => new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 }).format(n);
const pct = (n) => `${n.toFixed(1)}%`;
const MONTHS = ["ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];

const PRESETS = {
  "Conserv.": { emoji:"🛡️", color:"border-blue-700 hover:border-blue-500 text-blue-300", vals:{ rent:18000, occupancy:80, mgmtFee:8, maintenance:1500, insurance:600, tax:400, other:400, propValue:2500000, loanAmt:1500000, loanRate:4.5, loanYears:25 }},
  "Moderate": { emoji:"⚖️", color:"border-yellow-700 hover:border-yellow-500 text-yellow-300", vals:{ rent:25000, occupancy:85, mgmtFee:7, maintenance:1200, insurance:600, tax:400, other:300, propValue:3500000, loanAmt:2000000, loanRate:4.0, loanYears:25 }},
  "Optimistic":{ emoji:"🚀", color:"border-emerald-700 hover:border-emerald-500 text-emerald-300", vals:{ rent:30000, occupancy:95, mgmtFee:5, maintenance:1000, insurance:600, tax:400, other:300, propValue:4000000, loanAmt:2500000, loanRate:3.5, loanYears:20 }},
};

export default function App() {
  const [rent, setRent] = useState(22000);
  const [propValue, setPropValue] = useState(3500000);
  const [occupancy, setOccupancy] = useState(85);
  const [mgmtFee, setMgmtFee] = useState(8);
  const [maintenance, setMaintenance] = useState(1500);
  const [insurance, setInsurance] = useState(700);
  const [tax, setTax] = useState(500);
  const [other, setOther] = useState(400);
  const [loanAmt, setLoanAmt] = useState(2500000);
  const [loanRate, setLoanRate] = useState(4.5);
  const [loanYears, setLoanYears] = useState(20);
  const [activeTab, setActiveTab] = useState("overview");

  const monthlyMortgage = useMemo(() => {
    if (loanAmt === 0) return 0;
    const r = loanRate / 100 / 12, n = loanYears * 12;
    return loanAmt * (r * Math.pow(1+r,n)) / (Math.pow(1+r,n)-1);
  }, [loanAmt, loanRate, loanYears]);

  // --- Core Income ---
  const grossMonthly = rent * (occupancy / 100);          // รายได้จริงหลัง vacancy
  const grossAnnual  = grossMonthly * 12;

  // --- Monthly Expenses ---
  const mgmtCost     = grossMonthly * (mgmtFee / 100);   // คิดจากรายได้จริง ไม่ใช่ค่าเช่าเต็ม
  const fixedExpense = maintenance + insurance + tax + other + monthlyMortgage;
  const totalExpense = mgmtCost + fixedExpense;

  // --- Net ---
  const netMonthly = grossMonthly - totalExpense;
  const netAnnual  = netMonthly * 12;

  // --- Yields ---
  const grossYield = (rent * 12 / propValue) * 100;       // Gross Yield ใช้ค่าเช่าเต็ม (ไม่หัก vacancy) ตามมาตรฐานอุตสาหกรรม
  const netYield   = (netAnnual / propValue) * 100;        // Net Yield หลังหักทุกอย่างรวม mortgage

  // --- Cap Rate: NOI / Value (ไม่รวม financing) ---
  const annualNOI  = grossAnnual - (mgmtCost + maintenance + insurance + tax + other) * 12;
  const capRate    = (annualNOI / propValue) * 100;

  // --- Cash-on-Cash: Net Cash Flow / Equity ที่ลงจริง ---
  const equity     = propValue - loanAmt;
  const cashOnCash = equity > 0 ? (netAnnual / equity) * 100 : 0;

  // --- Break-even Occupancy: หา % ที่ทำให้ net = 0 ---
  // netMonthly = rent*occ - mgmtFee%*rent*occ - fixedExpense = 0
  // rent*occ*(1 - mgmtFee%) = fixedExpense
  // occ = fixedExpense / (rent*(1 - mgmtFee%))
  const breakevenOcc = rent > 0 ? (fixedExpense / (rent * (1 - mgmtFee / 100))) * 100 : 100;

  // detect active preset
  const activePreset = useMemo(() => {
    for (const [key, p] of Object.entries(PRESETS)) {
      const v = p.vals;
      if (rent===v.rent && occupancy===v.occupancy && mgmtFee===v.mgmtFee && maintenance===v.maintenance &&
          insurance===v.insurance && tax===v.tax && other===v.other && propValue===v.propValue &&
          loanAmt===v.loanAmt && loanRate===v.loanRate && loanYears===v.loanYears) return key;
    }
    return null;
  }, [rent,occupancy,mgmtFee,maintenance,insurance,tax,other,propValue,loanAmt,loanRate,loanYears]);

  const cashFlowData = MONTHS.map((m,i) => {
    const s = [0.95,0.9,1.0,1.05,1.1,1.0,0.95,0.95,1.0,1.05,1.1,1.15][i];
    const inc = grossMonthly * s, exp = totalExpense;
    return { month:m, รายได้:Math.round(inc), ค่าใช้จ่าย:Math.round(exp), กำไร:Math.round(inc-exp) };
  });

  const plData = [
    { name:"ค่าเช่าทั้งหมด", value:rent*12, type:"income" },
    { name:"รายได้จริง (หลัง vacancy)", value:grossAnnual, type:"income" },
    { name:"ค่าจัดการ", value:mgmtCost*12, type:"expense" },
    { name:"ค่าซ่อมบำรุง", value:maintenance*12, type:"expense" },
    { name:"ประกันภัย", value:insurance*12, type:"expense" },
    { name:"ภาษี", value:tax*12, type:"expense" },
    { name:"ค่าใช้จ่ายอื่นๆ", value:other*12, type:"expense" },
    { name:"เงินผ่อนธนาคาร", value:monthlyMortgage*12, type:"expense" },
  ];

  // === SMART ADVISOR LOGIC ===
  const advisorTips = useMemo(() => {
    const tips = [];
    const rentToValue = (rent * 12 / propValue) * 100;
    const unnecessaryExpense = maintenance + insurance + other;
    const currentMonth = new Date().getMonth();
    const highSeasonMonths = [10,11,0,3,4];
    const isHighSeason = highSeasonMonths.includes(currentMonth);
    const nextHighSeason = currentMonth <= 4 ? "เมษายน–พฤษภาคม" : "พฤศจิกายน–มกราคม";

    // --- ราคาเช่า vs ตลาด ---
    if (rentToValue < 4)
      tips.push({ icon:"💡", color:"yellow", title:"ราคาเช่าต่ำกว่าตลาด", body:`Gross Yield ${rentToValue.toFixed(1)}% ต่ำกว่าเกณฑ์ดี (4–6%) ลองปรับค่าเช่าขึ้นอีก ${fmt(Math.max(propValue*0.005-rent,0))}/เดือน เพื่อให้ได้ Yield ที่น่าพอใจ` });
    else if (rentToValue >= 4 && rentToValue < 6)
      tips.push({ icon:"✅", color:"emerald", title:"ราคาเช่าอยู่ในเกณฑ์ตลาด", body:`Gross Yield ${rentToValue.toFixed(1)}% อยู่ในช่วงมาตรฐาน (4–6%) ของอสังหาฯ ไทย ราคาเช่าปัจจุบันเหมาะสมดีแล้ว` });
    else
      tips.push({ icon:"🌟", color:"emerald", title:"ราคาเช่าดีกว่าตลาด", body:`Gross Yield ${rentToValue.toFixed(1)}% สูงกว่าค่าเฉลี่ยตลาด (4–6%) แสดงว่าคุณตั้งราคาได้ดีมาก` });

    // --- Yield เตือน ---
    if (netYield < 0)
      tips.push({ icon:"🚨", color:"red", title:"Net Yield ติดลบ — ขาดทุน", body:`Net Yield ${netYield.toFixed(1)}% ติดลบ ควรลดค่าใช้จ่ายหรือขึ้นค่าเช่าก่อนตัดสินใจปล่อยเช่าต่อ` });
    else if (netYield < 2)
      tips.push({ icon:"📉", color:"orange", title:"Net Yield ต่ำกว่าเกณฑ์", body:`Net Yield ${netYield.toFixed(1)}% ต่ำกว่าดอกเบี้ยเงินฝากออมทรัพย์ ลองรีไฟแนนซ์หรือลดค่าใช้จ่ายคงที่` });
    else if (netYield >= 5)
      tips.push({ icon:"🏆", color:"emerald", title:"Net Yield ดีเยี่ยม", body:`Net Yield ${netYield.toFixed(1)}% อยู่ในระดับที่นักลงทุนมืออาชีพพอใจ (>5%) รักษาระดับนี้ไว้` });

    // --- ค่าใช้จ่ายที่ลดได้ ---
    if (mgmtFee > 8)
      tips.push({ icon:"✂️", color:"blue", title:"ค่าจัดการสูงกว่ามาตรฐาน", body:`ค่าจัดการ ${mgmtFee}% สูงกว่าค่าเฉลี่ย (5–8%) เจรจาใหม่หรือดูแลเองบางส่วนประหยัดได้ ${fmt((mgmtFee-8)/100*grossMonthly)}/เดือน` });
    if (unnecessaryExpense > rent * 0.15)
      tips.push({ icon:"🔧", color:"blue", title:"ค่าซ่อม+ประกัน+อื่นๆ สูงเกินไป", body:`รวม ${fmt(unnecessaryExpense)}/เดือน (${((unnecessaryExpense/rent)*100).toFixed(0)}% ของค่าเช่า) เกิน 15% ลองเปรียบเทียบประกันใหม่ทุกปี และตั้ง maintenance fund แบบรายปีแทน` });
    if (loanRate > 5)
      tips.push({ icon:"🏦", color:"purple", title:"ดอกเบี้ยสูง — ควรรีไฟแนนซ์", body:`ดอกเบี้ย ${loanRate}% สูงกว่าตลาด (3.5–4.5%) การรีไฟแนนซ์อาจประหยัดได้ถึง ${fmt(monthlyMortgage*0.15)}/เดือน` });

    // --- เวลาขึ้นราคา ---
    if (occupancy >= 85 && isHighSeason)
      tips.push({ icon:"📅", color:"emerald", title:"ตอนนี้คือช่วงดีที่สุดในการขึ้นราคา!", body:`Occupancy ${occupancy}% + High Season ตอนนี้ ขึ้นค่าเช่า 5–10% (${fmt(rent*0.05)}–${fmt(rent*0.1)}/เดือน) ได้เลย โอกาสผู้เช่าออกต่ำมาก` });
    else if (occupancy >= 85 && !isHighSeason)
      tips.push({ icon:"📅", color:"yellow", title:"รอขึ้นราคาช่วง High Season", body:`Occupancy ดีที่ ${occupancy}% แต่ยังไม่ใช่ช่วงพีค รอถึง${nextHighSeason}แล้วค่อยขึ้นราคาจะได้ผลดีกว่า` });
    else if (occupancy < 80)
      tips.push({ icon:"⚠️", color:"orange", title:"Occupancy ต่ำ — อย่าเพิ่งขึ้นราคา", body:`Occupancy ${occupancy}% ต่ำ ควรเพิ่มการตลาดหรือลดราคา 5–10% ก่อน รายได้สม่ำเสมอดีกว่าห้องว่าง` });

    return tips;
  }, [rent,propValue,occupancy,mgmtFee,maintenance,insurance,other,tax,netYield,grossMonthly,monthlyMortgage,loanRate]);

  const tipColors = {
    yellow:  "border-yellow-800 bg-yellow-900/20 text-yellow-300",
    emerald: "border-emerald-800 bg-emerald-900/20 text-emerald-300",
    red:     "border-red-900 bg-red-900/30 text-red-300",
    orange:  "border-orange-800 bg-orange-900/20 text-orange-300",
    blue:    "border-blue-800 bg-blue-900/20 text-blue-300",
    purple:  "border-purple-800 bg-purple-900/20 text-purple-300",
  };

  const Slider = ({ label, value, setValue, min, max, step=1, prefix="", suffix="", format=fmtN }) => (
    <div className="mb-3">
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs text-gray-400">{label}</span>
        <span className="text-xs font-bold text-emerald-400">{prefix}{typeof format==='function'?format(value):value}{suffix}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e=>setValue(Number(e.target.value))}
        className="w-full h-1.5 rounded appearance-none cursor-pointer"
        style={{background:`linear-gradient(to right,#10b981 0%,#10b981 ${((value-min)/(max-min))*100}%,#374151 ${((value-min)/(max-min))*100}%,#374151 100%)`}}
      />
    </div>
  );

  const KPI = ({ label, value, sub, color="text-white", up }) => (
    <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className={`text-xl font-bold ${color}`}>{value}</p>
      {sub && <p className={`text-xs mt-1 ${up===true?'text-emerald-400':up===false?'text-red-400':'text-gray-500'}`}>{sub}</p>}
    </div>
  );

  const customTooltip = ({ active, payload, label }) => {
    if (!active||!payload?.length) return null;
    return (
      <div className="bg-gray-900 border border-gray-700 rounded-lg p-3 text-xs">
        <p className="text-gray-300 font-semibold mb-1">{label}</p>
        {payload.map((p,i)=><p key={i} style={{color:p.color}}>{p.name}: {fmt(p.value)}</p>)}
      </div>
    );
  };

  const tabs = [
    {id:"overview",label:"ภาพรวม"},
    {id:"cashflow",label:"Cash Flow"},
    {id:"pl",label:"P&L"},
    {id:"roi",label:"ROI / Yield"},
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-white" style={{fontFamily:"'Sarabun',sans-serif"}}>
      {/* Header */}
      <div className="bg-gray-900 border-b border-gray-800 px-6 py-4 flex justify-between items-center">
        <div>
          <h1 className="text-lg font-bold text-white">🏠 Rental Property Dashboard</h1>
          <p className="text-xs text-gray-400">วิเคราะห์การลงทุนอสังหาริมทรัพย์แบบ Real-time</p>
        </div>
        <div className={`px-3 py-1.5 rounded-full text-xs font-bold ${netMonthly>=0?'bg-emerald-900 text-emerald-300':'bg-red-900 text-red-300'}`}>
          {netMonthly>=0?'✅ กำไร':'⚠️ ขาดทุน'}
        </div>
      </div>

      <div className="flex flex-row gap-0">
        {/* LEFT PANEL */}
        <div className="w-72 shrink-0 bg-gray-900 border-r border-gray-800 p-4 min-h-screen overflow-y-auto">

          {/* Presets */}
          <p className="text-xs text-gray-500 mb-2">🎯 โหลดค่าแนะนำสำเร็จรูป</p>
          <div className="grid grid-cols-3 gap-1 mb-2">
            {Object.entries(PRESETS).map(([key,p]) => (
              <button key={key} onClick={()=>{const v=p.vals;setRent(v.rent);setOccupancy(v.occupancy);setMgmtFee(v.mgmtFee);setMaintenance(v.maintenance);setInsurance(v.insurance);setTax(v.tax);setOther(v.other);setPropValue(v.propValue);setLoanAmt(v.loanAmt);setLoanRate(v.loanRate);setLoanYears(v.loanYears);}}
                className={`rounded-lg border px-1 py-2 text-center transition-all bg-gray-900 cursor-pointer ${p.color} ${activePreset===key?'ring-2 ring-offset-1 ring-offset-gray-900 ring-white/30':''}`}>
                <div className="text-base">{p.emoji}</div>
                <div className="text-xs font-semibold mt-0.5 leading-tight">{key}</div>
              </button>
            ))}
          </div>
          <div className="mb-4 p-2.5 bg-gray-800 rounded-lg border border-gray-700 text-xs text-gray-400 leading-relaxed">
            <span className="text-blue-300 font-semibold">🛡️ Conserv.</span> occupancy ต่ำ ค่าใช้จ่ายสูง มือใหม่<br/>
            <span className="text-yellow-300 font-semibold">⚖️ Moderate</span> ค่าเฉลี่ยคอนโดเมือง<br/>
            <span className="text-emerald-300 font-semibold">🚀 Optimistic</span> ทำเลดี เต็มแทบตลอด
          </div>

          {/* Sliders */}
          <div className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-2">รายได้</div>
          <Slider label="ค่าเช่ารายเดือน" value={rent} setValue={setRent} min={3000} max={50000} step={500} prefix="฿" format={fmtN}/>
          <Slider label="อัตราการเข้าพัก (Occupancy)" value={occupancy} setValue={setOccupancy} min={50} max={100} step={1} suffix="%" format={n=>n}/>

          <div className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-2 mt-3">ค่าใช้จ่าย</div>
          <Slider label="ค่าจัดการ/นายหน้า" value={mgmtFee} setValue={setMgmtFee} min={0} max={20} step={0.5} suffix="%" format={n=>n}/>
          <Slider label="ค่าซ่อมบำรุง/เดือน" value={maintenance} setValue={setMaintenance} min={0} max={10000} step={100} prefix="฿" format={fmtN}/>
          <Slider label="ค่าประกัน/เดือน" value={insurance} setValue={setInsurance} min={0} max={5000} step={100} prefix="฿" format={fmtN}/>
          <Slider label="ภาษีที่ดิน/เดือน" value={tax} setValue={setTax} min={0} max={5000} step={100} prefix="฿" format={fmtN}/>
          <Slider label="ค่าใช้จ่ายอื่นๆ/เดือน" value={other} setValue={setOther} min={0} max={5000} step={100} prefix="฿" format={fmtN}/>

          <div className="text-xs font-semibold text-blue-400 uppercase tracking-wider mb-2 mt-3">สินเชื่อ / Mortgage</div>
          <Slider label="ราคาทรัพย์สิน" value={propValue} setValue={setPropValue} min={500000} max={20000000} step={100000} prefix="฿" format={fmtN}/>
          <Slider label="วงเงินกู้" value={loanAmt} setValue={setLoanAmt} min={0} max={propValue} step={100000} prefix="฿" format={fmtN}/>
          <Slider label="ดอกเบี้ย (%/ปี)" value={loanRate} setValue={setLoanRate} min={1} max={10} step={0.1} suffix="%" format={n=>n.toFixed(1)}/>
          <Slider label="ระยะเวลากู้ (ปี)" value={loanYears} setValue={setLoanYears} min={5} max={30} step={1} suffix=" ปี" format={n=>n}/>
        </div>

        {/* RIGHT PANEL */}
        <div className="flex-1 p-5 overflow-auto">
          <div className="flex gap-2 mb-5 bg-gray-900 rounded-xl p-1 w-fit">
            {tabs.map(t=>(
              <button key={t.id} onClick={()=>setActiveTab(t.id)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${activeTab===t.id?'bg-emerald-600 text-white':'text-gray-400 hover:text-white'}`}>
                {t.label}
              </button>
            ))}
          </div>

          {/* OVERVIEW */}
          {activeTab==="overview" && (
            <div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                <KPI label="รายได้สุทธิ/เดือน" value={fmt(netMonthly)} sub={`ต่อปี ${fmt(netAnnual)}`} color={netMonthly>=0?"text-emerald-400":"text-red-400"} up={netMonthly>=0}/>
                <KPI label="รายได้จริง/เดือน" value={fmt(grossMonthly)} sub={`Occupancy ${pct(occupancy)}`} color="text-blue-300"/>
                <KPI label="ค่าใช้จ่ายรวม/เดือน" value={fmt(totalExpense)} sub={`ผ่อนธนาคาร ${fmt(monthlyMortgage)}`} color="text-red-300" up={false}/>
                <KPI label="Break-even Occupancy" value={pct(breakevenOcc)} sub={breakevenOcc<=occupancy?"✅ ปลอดภัย":"⚠️ ต่ำกว่า Break-even"} color={breakevenOcc<=occupancy?"text-emerald-400":"text-orange-400"}/>
              </div>
              <div className="bg-gray-800 rounded-xl p-4 border border-gray-700 mb-4">
                <p className="text-xs font-semibold text-gray-300 mb-2 flex items-center gap-1">
                  🧠 Smart Advisor <span className="text-gray-600 font-normal">(real-time)</span>
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {advisorTips.map((t,i) => (
                    <div key={i} className={`rounded-lg border p-2.5 ${tipColors[t.color]}`}>
                      <p className="text-xs font-semibold mb-0.5">{t.icon} {t.title}</p>
                      <p className="text-xs text-gray-300 leading-relaxed">{t.body}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-gray-800 rounded-xl p-4 border border-gray-700 mb-4">
                <div className="grid grid-cols-5 gap-2">
                  {[60,70,80,90,100].map(occ=>{
                    const inc=rent*(occ/100), net=inc-totalExpense;
                    const isActive=occupancy>=occ-5&&occupancy<occ+5;
                    return (
                      <div key={occ} className={`rounded-lg p-3 text-center border ${isActive?'border-emerald-500 bg-emerald-900/30':'border-gray-700 bg-gray-900'}`}>
                        <p className="text-xs text-gray-400">{occ}%</p>
                        <p className="text-xs text-gray-500 mt-0.5">{fmt(rent*(occ/100))}</p>
                        <p className={`text-xs font-bold mt-1 ${net>=0?'text-emerald-400':'text-red-400'}`}>{fmt(net)}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                <h3 className="text-sm font-bold text-gray-300 mb-3">💰 Sensitivity: ราคาเช่า vs กำไรสุทธิ/ปี</h3>
                <div className="grid grid-cols-5 gap-2">
                  {[-20,-10,0,10,20].map(delta=>{
                    const adjRent=rent*(1+delta/100), adjGross=adjRent*(occupancy/100);
                    const adjMgmt=adjGross*(mgmtFee/100);
                    const adjNet=(adjGross-adjMgmt-maintenance-insurance-tax-other-monthlyMortgage)*12;
                    return (
                      <div key={delta} className={`rounded-lg p-3 text-center border ${delta===0?'border-emerald-600 bg-emerald-900/20':'border-gray-700 bg-gray-900'}`}>
                        <p className="text-xs text-gray-400">{delta>0?'+':''}{delta}%</p>
                        <p className="text-xs text-gray-500 mt-0.5">{fmt(adjRent)}</p>
                        <p className={`text-xs font-bold mt-1 ${adjNet>=0?'text-emerald-400':'text-red-400'}`}>{fmt(adjNet)}</p>
                        {delta===0&&<p className="text-xs text-emerald-500 mt-0.5">◀ ปัจจุบัน</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* CASH FLOW */}
          {activeTab==="cashflow" && (
            <div>
              <div className="grid grid-cols-3 gap-3 mb-4">
                <KPI label="Cash Flow/เดือน" value={fmt(netMonthly)} color={netMonthly>=0?"text-emerald-400":"text-red-400"} up={netMonthly>=0}/>
                <KPI label="Cash Flow/ปี" value={fmt(netAnnual)} color={netAnnual>=0?"text-emerald-400":"text-red-400"} up={netAnnual>=0}/>
                <KPI label="Cash-on-Cash Return" value={pct(cashOnCash)} sub={`Equity ${fmt(equity)}`} color="text-blue-300"/>
              </div>
              <div className="bg-gray-800 rounded-xl p-4 border border-gray-700 mb-4">
                <h3 className="text-sm font-bold text-gray-300 mb-4">📈 Cash Flow Projection 12 เดือน</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <AreaChart data={cashFlowData}>
                    <defs>
                      <linearGradient id="inc" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/></linearGradient>
                      <linearGradient id="profit" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/><stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2937"/>
                    <XAxis dataKey="month" tick={{fill:'#9ca3af',fontSize:11}}/>
                    <YAxis tick={{fill:'#9ca3af',fontSize:11}} tickFormatter={v=>`${(v/1000).toFixed(0)}k`}/>
                    <Tooltip content={customTooltip}/>
                    <Legend wrapperStyle={{fontSize:12}}/>
                    <Area type="monotone" dataKey="รายได้" stroke="#10b981" fill="url(#inc)" strokeWidth={2}/>
                    <Area type="monotone" dataKey="ค่าใช้จ่าย" stroke="#ef4444" fill="none" strokeWidth={2} strokeDasharray="4 2"/>
                    <Area type="monotone" dataKey="กำไร" stroke="#3b82f6" fill="url(#profit)" strokeWidth={2}/>
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                <h3 className="text-sm font-bold text-gray-300 mb-3">💸 สรุปค่าใช้จ่ายรายเดือน</h3>
                <div className="space-y-2">
                  {[{label:"ค่าจัดการ",val:mgmtCost},{label:"ค่าซ่อมบำรุง",val:maintenance},{label:"ค่าประกัน",val:insurance},{label:"ภาษี",val:tax},{label:"อื่นๆ",val:other},{label:"ผ่อนธนาคาร",val:monthlyMortgage}].map(item=>(
                    <div key={item.label} className="flex justify-between items-center">
                      <span className="text-xs text-gray-400">{item.label}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-gray-700 rounded-full h-1.5"><div className="bg-red-400 h-1.5 rounded-full" style={{width:`${Math.min((item.val/totalExpense)*100,100)}%`}}/></div>
                        <span className="text-xs text-red-300 w-20 text-right">{fmt(item.val)}</span>
                      </div>
                    </div>
                  ))}
                  <div className="flex justify-between items-center pt-2 border-t border-gray-700">
                    <span className="text-xs font-bold text-gray-300">รวมค่าใช้จ่าย</span>
                    <span className="text-sm font-bold text-red-400">{fmt(totalExpense)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* P&L */}
          {activeTab==="pl" && (
            <div>
              <div className="grid grid-cols-3 gap-3 mb-4">
                <KPI label="รายได้รวม/ปี" value={fmt(grossAnnual)} color="text-emerald-400" up={true}/>
                <KPI label="ค่าใช้จ่ายรวม/ปี" value={fmt(totalExpense*12)} color="text-red-400" up={false}/>
                <KPI label="กำไรสุทธิ/ปี" value={fmt(netAnnual)} color={netAnnual>=0?"text-blue-300":"text-red-400"} up={netAnnual>=0}/>
              </div>
              <div className="bg-gray-800 rounded-xl p-4 border border-gray-700 mb-4">
                <h3 className="text-sm font-bold text-gray-300 mb-4">📊 Profit & Loss Statement (รายปี)</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={cashFlowData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2937"/>
                    <XAxis dataKey="month" tick={{fill:'#9ca3af',fontSize:11}}/>
                    <YAxis tick={{fill:'#9ca3af',fontSize:11}} tickFormatter={v=>`${(v/1000).toFixed(0)}k`}/>
                    <Tooltip content={customTooltip}/>
                    <Legend wrapperStyle={{fontSize:12}}/>
                    <Bar dataKey="รายได้" fill="#10b981" radius={[3,3,0,0]}/>
                    <Bar dataKey="ค่าใช้จ่าย" fill="#ef4444" radius={[3,3,0,0]}/>
                    <Bar dataKey="กำไร" fill="#3b82f6" radius={[3,3,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                <h3 className="text-sm font-bold text-gray-300 mb-3">📋 P&L Breakdown</h3>
                <div className="space-y-2">
                  {plData.map(item=>(
                    <div key={item.name} className="flex justify-between items-center py-1.5 border-b border-gray-700/50">
                      <span className="text-xs text-gray-400">{item.name}</span>
                      <span className={`text-sm font-semibold ${item.type==='income'?'text-emerald-400':'text-red-400'}`}>{item.type==='expense'?'-':''}{fmt(item.value)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center pt-2">
                    <span className="text-sm font-bold text-white">กำไรสุทธิ</span>
                    <span className={`text-base font-bold ${netAnnual>=0?'text-emerald-400':'text-red-400'}`}>{fmt(netAnnual)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ROI */}
          {activeTab==="roi" && (
            <div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                <KPI label="Gross Yield" value={pct(grossYield)} sub="รายได้เช่า / มูลค่าทรัพย์" color="text-emerald-400"/>
                <KPI label="Net Yield" value={pct(netYield)} sub="หลังหักค่าใช้จ่ายทั้งหมด" color={netYield>0?"text-blue-300":"text-red-400"}/>
                <KPI label="Cap Rate" value={pct(capRate)} sub="ไม่รวม Mortgage" color="text-purple-400"/>
                <KPI label="Cash-on-Cash" value={pct(cashOnCash)} sub={`ลงทุนจริง ${fmt(equity)}`} color="text-orange-300"/>
              </div>
              <div className="bg-gray-800 rounded-xl p-4 border border-gray-700 mb-4">
                <h3 className="text-sm font-bold text-gray-300 mb-3">📐 Yield Benchmark (อสังหาฯ ไทย)</h3>
                {[{label:"Gross Yield",val:grossYield,ok:4,good:6},{label:"Net Yield",val:netYield,ok:2,good:5},{label:"Cap Rate",val:capRate,ok:4,good:6},{label:"Cash-on-Cash",val:cashOnCash,ok:5,good:8}].map(item=>{
                  const color=item.val>=item.good?'#10b981':item.val>=item.ok?'#f59e0b':'#ef4444';
                  const lbl=item.val>=item.good?'🟢 ดีมาก':item.val>=item.ok?'🟡 พอใช้':'🔴 ต่ำ';
                  return (
                    <div key={item.label} className="flex items-center gap-3 mb-3">
                      <span className="text-xs text-gray-400 w-28">{item.label}</span>
                      <div className="flex-1 bg-gray-700 rounded-full h-2"><div className="h-2 rounded-full transition-all" style={{width:`${Math.min((item.val/15)*100,100)}%`,background:color}}/></div>
                      <span className="text-sm font-bold w-12 text-right" style={{color}}>{pct(item.val)}</span>
                      <span className="text-xs w-16">{lbl}</span>
                    </div>
                  );
                })}
              </div>
              <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                <h3 className="text-sm font-bold text-gray-300 mb-3">🎯 สรุปการลงทุน</h3>
                <div className="grid grid-cols-2 gap-3">
                  {[{label:"มูลค่าทรัพย์สิน",val:fmt(propValue)},{label:"วงเงินกู้",val:fmt(loanAmt)},{label:"เงินลงทุนจริง (Equity)",val:fmt(equity)},{label:"ผ่อนธนาคาร/เดือน",val:fmt(monthlyMortgage)},{label:"Payback Period",val:netAnnual>0?`${(equity/netAnnual).toFixed(1)} ปี`:"N/A"},                  {label:"Break-even Occupancy",val:pct(breakevenOcc)}].map(item=>(
                    <div key={item.label} className="bg-gray-900 rounded-lg p-3">
                      <p className="text-xs text-gray-500">{item.label}</p>
                      <p className="text-sm font-bold text-white mt-0.5">{item.val}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
