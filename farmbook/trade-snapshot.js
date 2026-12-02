'use strict';
(() => {
  const snapshot = {"version":1,"source":"model","rankings":{"crop_offer":["check","pack"],"crop_buyer":["bulk","check"],"crop_request":["partial","deadline"],"crop_grower":["transport","deadline"],"rental_offer":["operator","transport"],"rental_request":["area","dates"],"rental_supplier":["access","dates"],"input_offer":["input_label","available"],"input_request":["input_spec","input_date"],"funding_offer":["written","fees"],"funding_request":["purpose","season"],"funding_investor":["plan","purpose"],"livestock_offer":["animal_view","weighing"],"livestock_weight":["live_weight","animal_view"],"general":["terms","timing"]}};
  if (typeof module === 'object' && module.exports) module.exports = snapshot;
  else window.FarmbookTradeSnapshot = snapshot;
})();
