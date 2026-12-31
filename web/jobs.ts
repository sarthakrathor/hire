// Fictional sample snapshot. Day offsets use the first visit in this tab.
const employers = ['Digital Systems Institute','National Water Lab','Public Mobility Centre','Space Research Unit','Energy Systems Board','Civic Data Mission']
const rows: [string,number,string,string,number,number,number,string][] = [
  ['Software Engineer',0,'Bengaluru','TypeScript, React, SQL',2,12,4,'B.Tech'],
  ['Data Engineer',5,'New Delhi','Python, Spark, SQL',1,2,6,'B.Tech'],
  ['Research Associate',1,'Pune','GIS, Python',0,9,2,'M.Sc'],
  ['Field Deployment Engineer',2,'Mumbai','Linux, Networks',3,6,8,'B.Tech'],
  ['Systems Analyst',3,'Hyderabad','Linux, C++',2,16,3,'MCA'],
  ['Electrical Engineer',4,'Chennai','Power systems, CAD',0,5,5,'B.Tech'],
  ['Data Scientist',5,'Bengaluru','Python, ML',3,20,2,'M.Sc'],
  ['Project Assistant',1,'Pune','Excel, Sampling',0,7,4,'B.Sc'],
  ['Frontend Engineer',0,'New Delhi','React, CSS',1,14,2,'MCA'],
  ['Technical Officer',3,'Hyderabad','RF, Electronics',4,24,1,'B.Tech'],
  ['Graduate Engineer',2,'Mumbai','CAD, Mechanical',0,1,12,'B.Tech'],
  ['Backend Engineer',0,'Bengaluru','Java, SQL',2,11,5,'B.Tech'],
  ['Research Fellow',1,'Pune','Hydrology',0,-1,1,'M.Sc'],
  ['Network Engineer',2,'Mumbai','Networks',1,3,2,'B.Tech']
]
export const day = 86400000
export const today = () => Math.floor((Date.now()+19800000)/day)
const base = Number(sessionStorage.getItem('hire-sample-v1') || today())
sessionStorage.setItem('hire-sample-v1',String(base))
export const date = (n:number) => new Date(n*day).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
export const jobs = rows.map(([title,org,city,skills,years,days,seats,degree],i)=>({
  title,org,employer: employers[org],city,skills,years,seats,degree,
  id:'DEMO-'+(101+i), start:base-Math.floor(i/2), end:base+days,
  mode:i===7?'Walk-in':'Online', withdrawn:i===13
}))
