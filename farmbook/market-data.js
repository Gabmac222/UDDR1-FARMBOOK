"use strict";
window.FarmbookData = (() => {
  const people = {
    Farmer: {name: "John Misa", place: "Bayambang", short: "John", initials: "JM"},
    Buyer: {name: "Coco Mart", place: "Quezon City", short: "Coco Mart", initials: "CM"},
    Investor: {name: "Tang Goal", place: "Makati", short: "Tang", initials: "TG"},
    Seller: {name: "Ani Agri Supply", place: "Urdaneta", short: "Ani", initials: "AS"}
  };
  const psa = "https://psa.gov.ph/system/files/aad/Full%20Report_Third%20Quarter%202026%20Value%20of%20Production%20in%20Agriculture%20and%20Fisheries.pdf#page=26";
  const da = "https://www.da.gov.ph/psa-data-note-increase-in-aug-palay-price-da-says-rise-to-provide-cost-buffer/";
  const benchmarks = {
    palay: {name: "Palay", en: "Dry paddy rice", icon: "wheat", price: 23.57, agency: "DA / PSA", area: "Ilocos Region", period: "Aug 2026", source: da},
    tomato: {name: "Kamatis", en: "Tomato", icon: "tomato", price: 38.19, agency: "PSA", area: "Philippines", period: "Jul–Sep 2026", source: psa},
    eggplant: {name: "Talong", en: "Eggplant", icon: "eggplant", price: 46.64, agency: "PSA", area: "Philippines", period: "Jul–Sep 2026", source: psa}
  };
  const rows = [
    ["bigas","Bigas","Crops","Selling",50,"kg","250 kg","Farmer","rice","Freshly milled rice. Available in 25 kg sacks for pickup in Bayambang."],
    ["kamatis","Kamatis","Crops","Selling",20,"kg","80 kg","Farmer","tomatoes","Ripe local tomatoes, sorted and ready for pickup in crates.","tomato"],
    ["tractor","Tractor rental","Equipment","Looking for",8000,"day","2 days","Farmer","tractor","Looking for a tractor and operator for two days of land preparation."],
    ["talong","Talong","Crops","Selling",30,"kg","60 kg","Farmer","eggplants","Fresh long purple eggplants. Harvested for local pickup.","eggplant"],
    ["malagkit","Malagkit","Crops","Buying",65,"kg","100 kg","Buyer","malagkit","Coco Mart is sourcing glutinous rice for its Quezon City shop."],
    ["need-bigas","Bigas","Crops","Buying",60,"kg","100 kg","Buyer","rice","Need bigas at up to ₱60 per kilo. Pickup in Quezon City. Message your available quantity."],
    ["ubeloan","Ube farm loan","Capital","Looking for",50000,"loan","1 season","Farmer","ube","Puhunan for planting materials and labor for an ube farm."],
    ["ubejam","Ube jam","Crops","Buying",115,"jar","60 jars","Buyer","ubejam","Looking for local makers of ube jam in 250 g jars."],
    ["piggery","Piggery / poultry loan","Capital","Funding",50000,"loan","5 months","Investor","piggery","Sample offer for a small piggery or poultry farm. Proposed interest is 6% for the full five-month term."],
    ["tractorhire","Tractor with operator","Equipment","For rent",8000,"day","1 tractor","Seller","tractor","Day rental with an operator. Message to confirm field size and dates."],
    ["palay","Dry palay","Crops","Selling",24,"kg","400 kg","Farmer","palay","Dried palay in sacks, ready for collection.","palay"],
    ["baboy","Baboy","Livestock","Selling",195,"kg","2 heads","Farmer","piggery","Live hogs. Price is per kilogram of live weight."],
    ["fertilizer","Organic fertilizer","Inputs","Selling",650,"sack","20 sacks","Seller","fertilizer","Available in 50 kg sacks for collection in Urdaneta."],
    ["need-fertilizer","Organic fertilizer","Inputs","Looking for",650,"sack","4 sacks","Farmer","fertilizer","Looking for four 50 kg sacks for the next planting cycle. Please quote a per-sack price for Bayambang pickup."]
  ];
  const listings = rows.map(([id,title,category,kind,price,unit,quantity,role,picture,detail,benchmark]) => ({
    id,title,category,kind,price,unit,quantity,role,detail,benchmark,
    image: picture ? "assets/" + picture + ".webp" : "",
    person: people[role].name, place: people[role].place
  }));
  listings.push(
    {id:"retail-ubejar", title:"Ube jam", category:"Crops", kind:"Selling", price:120, unit:"jar", quantity:"12 jars",
      role:"Seller", person:"Mila Santos", place:"Quezon City", image:"assets/ubejam.webp", detail:"250 g per jar. Message the seller to confirm a pickup time.",
      retail:{shop:"Coco Harvest Stall", pickup:"Saturday market pickup counter"}},
    {id:"retail-kamatis", title:"Kamatis", category:"Crops", kind:"Selling", price:35, unit:"kg", quantity:"8 kg",
      role:"Farmer", person:"Lito Ramos", place:"Bayambang", image:"assets/tomatoes.webp", detail:"Ripe tomatoes sold by the kilo.",
      retail:{shop:"Lito’s Gulayan", pickup:"Vegetable stalls, public market"}},
    {id:"retail-bigas", title:"Bigas", category:"Crops", kind:"Selling", price:55, unit:"kg", quantity:"18 kg",
      role:"Seller", person:"Rosa Cruz", place:"Makati", image:"assets/rice.webp", detail:"Locally milled rice. Bring your own bag.",
      retail:{shop:"Rosa’s Bigasan", pickup:"Barangay market entrance"}}
  );
  return {people, benchmarks, listings};
})();
