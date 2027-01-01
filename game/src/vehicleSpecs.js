// Gameplay calibrations for the supplied models, not manufacturer data.
// kW at the driven wheels, kg, static front fraction, yaw radius (m),
// suspension rate scale, pedal rise (s), low-speed torque scale,
// tire package, steering response (%).
const tires = {
 // Front and rear lateral multipliers, drive limit (Fz), grip recovery (s).
 touring:  [.84, .89, .88, .245],
 classic:  [.85, .89, .94, .188],
 street:   [.93, .96, 1.03, .155],
 rearEngineSport: [1.09, 1.01, 1.08, .112],
 sport:    [1.02,1.06,1.16, .112],
 track:    [1.07,1.12,1.22, .090],
 drift:    [1.01,1.015,1.14, .168],
 muscle:   [.94, .97,1.15, .182],
};
function car(id,name,sub,kw,mass,front,yawRadius,spring,pedal,lowTorque,tire,turn){
 const [frontBite,bite,driveGrip,recovery]=tires[tire];
 return {id,name,sub,kw,tire,turn,blurb:sub+' · RWD',img:'src/models/roster/'+id+'.png',
  chassis:{mass,front,yawRadius,spring,pedal,lowTorque,frontBite,bite,driveGrip,recovery}};
}
export const launch=[
 car('ae86','AE86','Starter',100,970,.515,1.19,.98,.115,.85,'street',12),
 car('s13','Silvia S13','Starter',145,1160,.535,1.27,.95,.180,.91,'street',8),
 car('e30','E30 M3','Starter',153,1210,.505,1.23,1.07,.105,.96,'sport',11),
 car('s14','Silvia S14','Mid',175,1270,.54,1.31,1.03,.205,.92,'drift',6),
 car('fc','RX-7 FC','Mid',166,1240,.495,1.20,1.09,.165,.82,'street',15),
 car('z350','350Z','Mid',214,1480,.535,1.34,1.15,.100,1.09,'sport',4),
 car('m3e46','E46 M3','Mid',245,1520,.505,1.36,1.13,.125,.96,'track',7),
 car('chaser','JZX100 Chaser','Heavy sedan',220,1500,.55,1.48,.93,.225,1.01,'street',-6),
 car('crown','Crown','Heavy sedan',185,1680,.53,1.51,.78,.205,1.05,'touring',-5),
 car('mk4','Supra MK4','Power',300,1540,.54,1.40,1.12,.265,.88,'sport',-2),
 car('fd','RX-7 FD','Power',242,1250,.50,1.17,1.18,.145,.90,'drift',16),
 car('s197','Mustang S197','Muscle',285,1610,.555,1.45,1.02,.090,1.15,'muscle',-7)
];
// Future unlocks participate in the same physics tests, never the selector.
const reserves=[
 car('bmw850','850i','GT',218,1850,.54,1.55,.94,.16,1.07,'street',-10),
 car('ct5','CT5-V Blackwing','Sedan',420,1880,.54,1.52,1.14,.115,1.12,'track',-4),
 car('chevelle','Chevelle 454','Muscle',265,1710,.57,1.53,.84,.10,1.19,'classic',-13),
 car('c6','Corvette C6','Power',310,1460,.51,1.34,1.20,.100,1.10,'track',9),
 car('z240','240Z','Classic',122,1060,.52,1.23,.93,.130,.94,'classic',6),
 car('d620','620','Pickup',130,1120,.58,1.39,.86,.14,.96,'classic',-6),
 car('viper','Viper GTS','Power',347,1530,.49,1.37,1.16,.085,1.20,'sport',3),
 car('gt18','Mustang GT 2018','Muscle',323,1680,.54,1.43,1.10,.100,1.08,'sport',-2),
 car('shelby','Shelby GT500','Muscle',410,1760,.565,1.48,1.11,.115,1.18,'sport',-5),
 car('g35','G35','GT',202,1560,.54,1.42,.98,.125,1.03,'street',0),
 car('fb','RX-7 FB','Classic',128,1080,.49,1.18,1.01,.130,.82,'classic',13),
 car('sx180','180SX','Street',162,1210,.53,1.28,.97,.195,.93,'street',6),
 car('z370','370Z','Sport',240,1490,.53,1.30,1.17,.095,1.06,'track',8),
 car('onevia','Onevia','Drift',198,1180,.54,1.26,1.09,.175,.95,'drift',10),
 car('s15','Silvia S15','Sport',192,1250,.53,1.29,1.11,.170,.96,'sport',10),
 car('sileighty','Sileighty','Drift',209,1230,.535,1.30,1.06,.210,.92,'drift',7),
 car('strawberry','Strawberry','Drift',228,1260,.54,1.32,1.12,.190,.94,'drift',9),
 car('p964','911 964','Classic',195,1400,.405,1.32,1.28,.110,1.02,'rearEngineSport',7),
 car('gr86','GR86','Sport',165,1270,.535,1.22,1.12,.105,.94,'sport',13),
 car('supragr','GR Supra','Power',275,1530,.51,1.29,1.15,.165,1.04,'track',9)
];
export const locked=reserves.map(c=>c.id);
export const fleet=[...launch,...reserves];
export function configure(params,profile,turbo='none'){
 const {kw,chassis,turn}=profile;
 const boost={none:1,single:1.20,twin:1.36}[turbo];
 if(!boost)throw Error('Unknown turbo option');
 params.chassis=chassis;
 params.baseKW=kw;
 params.wheelKW=kw*boost;
 params.steeringBoost=turn/100;
}
