"use strict";

/** Provinces and main cities / municipalities per region, in the same order as Catalog.regions. */
const Places = (() => {
  const RAW = [
    { "Metro Manila": "Manila,Quezon City,Caloocan,Las Piñas,Makati,Malabon,Mandaluyong,Marikina,Muntinlupa,Navotas,Parañaque,Pasay,Pasig,Pateros,San Juan,Taguig,Valenzuela" },
    { Abra: "Bangued,Lagangilang", Apayao: "Kabugao,Luna", Benguet: "Baguio City,La Trinidad,Itogon,Tuba", Ifugao: "Lagawe,Banaue", Kalinga: "Tabuk City", "Mountain Province": "Bontoc,Sagada" },
    { "Ilocos Norte": "Laoag City,Batac City,Pagudpud", "Ilocos Sur": "Vigan City,Candon City", "La Union": "San Fernando City,Bauang,Agoo", Pangasinan: "Dagupan City,Urdaneta City,San Carlos City,Alaminos City,Lingayen" },
    { Batanes: "Basco", Cagayan: "Tuguegarao City,Aparri", Isabela: "Ilagan City,Cauayan City,Santiago City", "Nueva Vizcaya": "Bayombong,Solano", Quirino: "Cabarroguis" },
    { Aurora: "Baler", Bataan: "Balanga City,Mariveles", Bulacan: "Malolos City,Meycauayan City,San Jose del Monte City,Baliuag", "Nueva Ecija": "Cabanatuan City,Gapan City,Palayan City,San Jose City", Pampanga: "San Fernando City,Angeles City,Mabalacat City", Tarlac: "Tarlac City,Capas", Zambales: "Olongapo City,Iba" },
    { Batangas: "Batangas City,Lipa City,Tanauan City,Santo Tomas", Cavite: "Bacoor City,Imus City,Dasmariñas City,General Trias City,Tagaytay City,Cavite City", Laguna: "Calamba City,Santa Rosa City,San Pablo City,Biñan City,Cabuyao City", Quezon: "Lucena City,Tayabas City,Candelaria", Rizal: "Antipolo City,Cainta,Taytay,Rodriguez" },
    { Marinduque: "Boac", "Occidental Mindoro": "Mamburao,San Jose", "Oriental Mindoro": "Calapan City,Puerto Galera", Palawan: "Puerto Princesa City,Coron,El Nido", Romblon: "Romblon" },
    { Albay: "Legazpi City,Ligao City,Tabaco City", "Camarines Norte": "Daet", "Camarines Sur": "Naga City,Iriga City", Catanduanes: "Virac", Masbate: "Masbate City", Sorsogon: "Sorsogon City" },
    { Aklan: "Kalibo,Malay (Boracay)", Antique: "San Jose de Buenavista", Capiz: "Roxas City", Guimaras: "Jordan", Iloilo: "Iloilo City,Passi City,Oton", "Negros Occidental": "Bacolod City,Bago City,Kabankalan City,Silay City,Talisay City" },
    { Bohol: "Tagbilaran City,Panglao,Carmen,Talibon", Cebu: "Cebu City,Mandaue City,Lapu-Lapu City,City of Talisay,Danao City,Toledo City,Naga City,Carcar City,Bogo City,Consolacion,Liloan,Minglanilla,Cordova,Compostela,Argao,Moalboal,Badian,Oslob,Dalaguete,Medellin,Daanbantayan,San Fernando,Sibonga,Barili,Balamban,Asturias,Pinamungajan,Aloguinsan,Tuburan,Sogod,Carmen,Catmon", "Negros Oriental": "Dumaguete City,Bais City,Bayawan City,Tanjay City,Canlaon City", Siquijor: "Siquijor,Larena" },
    { Biliran: "Naval", "Eastern Samar": "Borongan City", Leyte: "Tacloban City,Ormoc City,Baybay City", "Northern Samar": "Catarman", Samar: "Catbalogan City,Calbayog City", "Southern Leyte": "Maasin City" },
    { "Zamboanga del Norte": "Dipolog City,Dapitan City", "Zamboanga del Sur": "Zamboanga City,Pagadian City", "Zamboanga Sibugay": "Ipil" },
    { Bukidnon: "Malaybalay City,Valencia City", Camiguin: "Mambajao", "Lanao del Norte": "Iligan City,Tubod", "Misamis Occidental": "Oroquieta City,Ozamiz City,Tangub City", "Misamis Oriental": "Cagayan de Oro City,Gingoog City" },
    { "Davao de Oro": "Nabunturan", "Davao del Norte": "Tagum City,Panabo City,Samal", "Davao del Sur": "Davao City,Digos City", "Davao Occidental": "Malita", "Davao Oriental": "Mati City" },
    { Cotabato: "Kidapawan City", Sarangani: "Alabel", "South Cotabato": "General Santos City,Koronadal City", "Sultan Kudarat": "Tacurong City" },
    { "Agusan del Norte": "Butuan City,Cabadbaran City", "Agusan del Sur": "Bayugan City", "Dinagat Islands": "San Jose", "Surigao del Norte": "Surigao City", "Surigao del Sur": "Tandag City,Bislig City" },
    { Basilan: "Isabela City,Lamitan City", "Lanao del Sur": "Marawi City", "Maguindanao del Norte": "Cotabato City", "Maguindanao del Sur": "Buluan", Sulu: "Jolo", "Tawi-Tawi": "Bongao" },
  ];

  const split = (provinces) => Object.fromEntries(Object.entries(provinces).map(([p, cities]) => [p, cities.split(",")]));
  return Object.freeze(Object.fromEntries(Catalog.regions.map((region, i) => [region, split(RAW[i])])));
})();
