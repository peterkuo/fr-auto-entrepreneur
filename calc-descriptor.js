'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "fr-auto-entrepreneur",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "FR",
    "jurisdiction": "FR-National",
    "taxYear": "2026",
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-15",
    "authority": "URSSAF / impots.gouv.fr / service-public.gouv.fr",
    "officialUrl": "https://www.autoentrepreneur.urssaf.fr/portail/accueil/sinformer-sur-le-statut/toutes-les-actualites.html",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Paris",
    "sources": [
      "URSSAF — Taux de cotisations sociales 2026 (12,3 % BIC vente, 21,2 % BIC services, 25,6 % BNC SSI, 23,2 % BNC CIPAV), réforme ACRE 2026 (−25 % dès le 01/07/2026, −50 % avant) et plafonds micro 2026–2028 (203 100 € / 83 600 €)",
      "Service-Public.fr / impots.gouv.fr — Micro-entrepreneur (F23267), franchise en base de TVA (85 000 € / 93 500 € et 37 500 € / 41 250 €), CFP (0,1 % / 0,2 % / 0,3 %) et versement libératoire IR (1,0 % / 1,7 % / 2,2 %)"
    ],
    "exclusions": [
      "Exclut la CFE, la TVA réelle en cas de dépassement des seuils et l'impôt sur le revenu au barème progressif hors versement libératoire"
    ],
    "assumptions": [
      "Chiffre d'affaires encaissé HT en euros, arrondi au centime le plus proche (0,5 centime compté pour 1)"
    ]
  },
  "ruleSets": [
    {
      "id": "fr-urssaf-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "fr2026"
    }
  ],
  "format": {
    "currency": "EUR",
    "moneyDigits": 2,
    "decimal": ",",
    "group": ".",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "cat",
      "type": "enum",
      "options": [
        "bic_vente",
        "bic_service",
        "bnc_ssi",
        "bnc_cipav"
      ],
      "default": "bic_vente",
      "privacy": "public",
      "required": true
    },
    {
      "id": "period",
      "type": "enum",
      "options": [
        "monthly",
        "quarterly",
        "annual"
      ],
      "default": "monthly",
      "privacy": "public",
      "required": true
    },
    {
      "id": "ca",
      "type": "money",
      "min": "0",
      "max": "1000000000",
      "default": "0",
      "allowGrouping": false,
      "allowSpaceGrouping": true,
      "signed": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "acre",
      "type": "enum",
      "options": [
        "none",
        "25",
        "50"
      ],
      "default": "none",
      "privacy": "public",
      "required": true
    },
    {
      "id": "vl",
      "type": "boolean",
      "default": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "cfpMode",
      "type": "enum",
      "options": [
        "artisan",
        "commercial"
      ],
      "default": "artisan",
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "sample-bic-vente-3500-monthly",
      "kind": "synthetic",
      "values": {
        "cat": "bic_vente",
        "period": "monthly",
        "ca": "3500",
        "acre": "none",
        "vl": false,
        "cfpMode": "artisan"
      }
    },
    {
      "id": "sample-bnc-ssi-50k-annual",
      "kind": "synthetic",
      "values": {
        "cat": "bnc_ssi",
        "period": "annual",
        "ca": "50000",
        "acre": "none",
        "vl": false,
        "cfpMode": "artisan"
      }
    }
  ],
  "params": {
    "fr2026": {
      "maxCaMinor": "1000000000",
      "rateDen": "1000000",
      "periodFactors": {
        "monthly": "12",
        "quarterly": "4",
        "annual": "1"
      },
      "acreKeepPct": {
        "25": "75",
        "50": "50",
        "none": "100"
      },
      "categories": {
        "bic_vente": {
          "socialBps": "1230",
          "cfpArtisanPpm": "1000",
          "cfpCommercialPpm": "1000",
          "vlPpm": "10000",
          "tvaBaseMinor": "8500000",
          "tvaMajoreMinor": "9350000",
          "microCapMinor": "20310000"
        },
        "bic_service": {
          "socialBps": "2120",
          "cfpArtisanPpm": "3000",
          "cfpCommercialPpm": "1000",
          "vlPpm": "17000",
          "tvaBaseMinor": "3750000",
          "tvaMajoreMinor": "4125000",
          "microCapMinor": "8360000"
        },
        "bnc_ssi": {
          "socialBps": "2560",
          "cfpArtisanPpm": "2000",
          "cfpCommercialPpm": "2000",
          "vlPpm": "22000",
          "tvaBaseMinor": "3750000",
          "tvaMajoreMinor": "4125000",
          "microCapMinor": "8360000"
        },
        "bnc_cipav": {
          "socialBps": "2320",
          "cfpArtisanPpm": "2000",
          "cfpCommercialPpm": "2000",
          "vlPpm": "22000",
          "tvaBaseMinor": "3750000",
          "tvaMajoreMinor": "4125000",
          "microCapMinor": "8360000"
        }
      }
    }
  },
  "nodes": [
    {
      "id": "checkedCaMinor",
      "op": "round.clamp",
      "args": [
        "$in.ca"
      ],
      "hardMin": {
        "minor": "0"
      },
      "hardMax": "$p.maxCaMinor",
      "errorField": "ca"
    },
    {
      "id": "periodFactor",
      "op": "lookup.exact",
      "args": [
        "$p.periodFactors",
        "$in.period"
      ]
    },
    {
      "id": "acreKeepPct",
      "op": "lookup.exact",
      "args": [
        "$p.acreKeepPct",
        "$in.acre"
      ]
    },
    {
      "id": "baseSocialBps",
      "op": "lookup.exact",
      "args": [
        "$p.categories",
        "$in.cat"
      ],
      "field": "socialBps"
    },
    {
      "id": "effectiveSocialPpm",
      "op": "math.mul",
      "args": [
        "$n.baseSocialBps",
        "$n.acreKeepPct"
      ]
    },
    {
      "id": "cfpArtisanPpm",
      "op": "lookup.exact",
      "args": [
        "$p.categories",
        "$in.cat"
      ],
      "field": "cfpArtisanPpm"
    },
    {
      "id": "cfpCommercialPpm",
      "op": "lookup.exact",
      "args": [
        "$p.categories",
        "$in.cat"
      ],
      "field": "cfpCommercialPpm"
    },
    {
      "id": "isCommercial",
      "op": "logic.eq",
      "args": [
        "$in.cfpMode",
        {
          "literal": "commercial"
        }
      ]
    },
    {
      "id": "cfpPpm",
      "op": "logic.if",
      "args": [
        "$n.isCommercial",
        "$n.cfpCommercialPpm",
        "$n.cfpArtisanPpm"
      ]
    },
    {
      "id": "vlBasePpm",
      "op": "lookup.exact",
      "args": [
        "$p.categories",
        "$in.cat"
      ],
      "field": "vlPpm"
    },
    {
      "id": "vlPpm",
      "op": "logic.if",
      "args": [
        "$in.vl",
        "$n.vlBasePpm",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "socialPlusCfpPpm",
      "op": "math.add",
      "args": [
        "$n.effectiveSocialPpm",
        "$n.cfpPpm"
      ]
    },
    {
      "id": "totalRatePpm",
      "op": "math.add",
      "args": [
        "$n.socialPlusCfpPpm",
        "$n.vlPpm"
      ]
    },
    {
      "id": "socialDueMinor",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedCaMinor",
        "$n.effectiveSocialPpm",
        "$p.rateDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "cfpDueMinor",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedCaMinor",
        "$n.cfpPpm",
        "$p.rateDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "vlDueMinor",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedCaMinor",
        "$n.vlPpm",
        "$p.rateDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "socialPlusCfpDueMinor",
      "op": "math.add",
      "args": [
        "$n.socialDueMinor",
        "$n.cfpDueMinor"
      ]
    },
    {
      "id": "totalDueMinor",
      "op": "math.add",
      "args": [
        "$n.socialPlusCfpDueMinor",
        "$n.vlDueMinor"
      ]
    },
    {
      "id": "rawNetMinor",
      "op": "math.sub",
      "args": [
        "$n.checkedCaMinor",
        "$n.totalDueMinor"
      ]
    },
    {
      "id": "netMinor",
      "op": "math.max",
      "args": [
        {
          "minor": "0"
        },
        "$n.rawNetMinor"
      ]
    },
    {
      "id": "tvaBaseMinor",
      "op": "lookup.exact",
      "args": [
        "$p.categories",
        "$in.cat"
      ],
      "field": "tvaBaseMinor"
    },
    {
      "id": "tvaMajoreMinor",
      "op": "lookup.exact",
      "args": [
        "$p.categories",
        "$in.cat"
      ],
      "field": "tvaMajoreMinor"
    },
    {
      "id": "microCapMinor",
      "op": "lookup.exact",
      "args": [
        "$p.categories",
        "$in.cat"
      ],
      "field": "microCapMinor"
    },
    {
      "id": "ceilingEur",
      "op": "math.divRound",
      "args": [
        "$n.microCapMinor",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "annualCaMinor",
      "op": "math.mul",
      "args": [
        "$n.checkedCaMinor",
        "$n.periodFactor"
      ]
    },
    {
      "id": "withinMicroCap",
      "op": "logic.lte",
      "args": [
        "$n.annualCaMinor",
        "$n.microCapMinor"
      ]
    },
    {
      "id": "gtMicro",
      "op": "logic.gt",
      "args": [
        "$n.annualCaMinor",
        "$n.microCapMinor"
      ]
    },
    {
      "id": "gtMajore",
      "op": "logic.gt",
      "args": [
        "$n.annualCaMinor",
        "$n.tvaMajoreMinor"
      ]
    },
    {
      "id": "gtBase",
      "op": "logic.gt",
      "args": [
        "$n.annualCaMinor",
        "$n.tvaBaseMinor"
      ]
    },
    {
      "id": "annualCaX10",
      "op": "math.mul",
      "args": [
        "$n.annualCaMinor",
        {
          "int": "10"
        }
      ]
    },
    {
      "id": "tvaBaseX8",
      "op": "math.mul",
      "args": [
        "$n.tvaBaseMinor",
        {
          "int": "8"
        }
      ]
    },
    {
      "id": "geNearBase",
      "op": "logic.gte",
      "args": [
        "$n.annualCaX10",
        "$n.tvaBaseX8"
      ]
    },
    {
      "id": "annualCaPos",
      "op": "logic.gt",
      "args": [
        "$n.annualCaMinor",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "isNear",
      "op": "logic.and",
      "args": [
        "$n.geNearBase",
        "$n.annualCaPos"
      ]
    },
    {
      "id": "lvlSafeOrNear",
      "op": "logic.if",
      "args": [
        "$n.isNear",
        {
          "literal": "near"
        },
        {
          "literal": "safe"
        }
      ]
    },
    {
      "id": "lvlUpToBase",
      "op": "logic.if",
      "args": [
        "$n.gtBase",
        {
          "literal": "base"
        },
        "$n.lvlSafeOrNear"
      ]
    },
    {
      "id": "lvlUpToMajore",
      "op": "logic.if",
      "args": [
        "$n.gtMajore",
        {
          "literal": "majore"
        },
        "$n.lvlUpToBase"
      ]
    },
    {
      "id": "tvaLevel",
      "op": "logic.if",
      "args": [
        "$n.gtMicro",
        {
          "literal": "micro"
        },
        "$n.lvlUpToMajore"
      ]
    },
    {
      "id": "annualCaX100",
      "op": "math.mul",
      "args": [
        "$n.annualCaMinor",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "tvaPctOfBase",
      "op": "math.divRound",
      "args": [
        "$n.annualCaX100",
        "$n.tvaBaseMinor"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "rawHeadroomMinor",
      "op": "math.sub",
      "args": [
        "$n.tvaBaseMinor",
        "$n.annualCaMinor"
      ]
    },
    {
      "id": "headroomBaseMinor",
      "op": "math.max",
      "args": [
        {
          "minor": "0"
        },
        "$n.rawHeadroomMinor"
      ]
    },
    {
      "id": "headroomBaseEur",
      "op": "math.divRound",
      "args": [
        "$n.headroomBaseMinor",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    }
  ],
  "outputs": [
    {
      "id": "checkedCaMinor",
      "ref": "$n.checkedCaMinor",
      "type": "money"
    },
    {
      "id": "effectiveSocialPpm",
      "ref": "$n.effectiveSocialPpm",
      "type": "integer",
      "unit": "ppm"
    },
    {
      "id": "cfpPpm",
      "ref": "$n.cfpPpm",
      "type": "integer",
      "unit": "ppm"
    },
    {
      "id": "vlPpm",
      "ref": "$n.vlPpm",
      "type": "integer",
      "unit": "ppm"
    },
    {
      "id": "totalRatePpm",
      "ref": "$n.totalRatePpm",
      "type": "integer",
      "unit": "ppm"
    },
    {
      "id": "socialDueMinor",
      "ref": "$n.socialDueMinor",
      "type": "money"
    },
    {
      "id": "cfpDueMinor",
      "ref": "$n.cfpDueMinor",
      "type": "money"
    },
    {
      "id": "vlDueMinor",
      "ref": "$n.vlDueMinor",
      "type": "money"
    },
    {
      "id": "totalDueMinor",
      "ref": "$n.totalDueMinor",
      "type": "money"
    },
    {
      "id": "netMinor",
      "ref": "$n.netMinor",
      "type": "money"
    },
    {
      "id": "annualCaMinor",
      "ref": "$n.annualCaMinor",
      "type": "money"
    },
    {
      "id": "tvaBaseMinor",
      "ref": "$n.tvaBaseMinor",
      "type": "money"
    },
    {
      "id": "tvaMajoreMinor",
      "ref": "$n.tvaMajoreMinor",
      "type": "money"
    },
    {
      "id": "microCapMinor",
      "ref": "$n.microCapMinor",
      "type": "money"
    },
    {
      "id": "ceilingEur",
      "ref": "$n.ceilingEur",
      "type": "integer",
      "unit": "EUR"
    },
    {
      "id": "withinMicroCap",
      "ref": "$n.withinMicroCap",
      "type": "boolean"
    },
    {
      "id": "tvaLevel",
      "ref": "$n.tvaLevel",
      "type": "text"
    },
    {
      "id": "tvaPctOfBase",
      "ref": "$n.tvaPctOfBase",
      "type": "integer",
      "unit": "%"
    },
    {
      "id": "headroomBaseMinor",
      "ref": "$n.headroomBaseMinor",
      "type": "money"
    },
    {
      "id": "headroomBaseEur",
      "ref": "$n.headroomBaseEur",
      "type": "integer",
      "unit": "EUR"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "netMinor",
          "totalDueMinor",
          "totalRatePpm",
          "annualCaMinor"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "result",
      "input",
      "detail"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "FR-AE-LAW-SPEC-C1-BNC-SSI-50K",
      "FR-AE-LAW-SPEC-C2-BIC-SVC-50K",
      "FR-AE-LAW-SPEC-C3-BIC-VENTE-100K",
      "FR-AE-LAW-SPEC-C4-BNC-SSI-50K-ACRE50",
      "FR-AE-LAW-SPEC-C5-BNC-SSI-80K-CEILING",
      "FR-AE-BIC-VENTE-MONTHLY-3500",
      "FR-AE-BNC-SSI-ANNUAL-30K-ACRE25-VL",
      "FR-AE-BIC-SVC-COMM-39K-ACRE50",
      "FR-AE-BNC-CIPAV-90K-OVER-MICRO",
      "FR-AE-BIC-VENTE-20EUR-ACRE25-HALF-UP",
      "FR-AE-BIC-VENTE-QUARTERLY-50775-MICRO",
      "FR-AE-BIC-VENTE-203100P01-OVER-CAP"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": false,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
