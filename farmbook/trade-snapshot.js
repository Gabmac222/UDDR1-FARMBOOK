'use strict';
(() => {
  const snapshot = {"version":1,"source":"model","rankings":{"crop_offer":["available","check"],"crop_buyer":["available","bulk"],"crop_request":["grade","deadline"],"crop_grower":["partial","grade"],"rental_offer":["operator","hours"],"rental_request":["dates","job"],"rental_supplier":["area","access"],"input_offer":["input_label","pickup"],"input_request":["input_spec","input_date"],"funding_offer":["repayments","fees"],"funding_request":["purpose","plan"],"funding_investor":["purpose","season"],"livestock_offer":["animal_view","weighing"],"livestock_weight":["live_weight","weighing"],"general":["terms","timing"]}};
  if (typeof module === 'object' && module.exports) module.exports = snapshot;
  else window.FarmbookTradeSnapshot = snapshot;
})();
