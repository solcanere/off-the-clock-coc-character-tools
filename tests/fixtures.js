export const craft = {
  name: "Test Investigator",
  playerName: "Test Player",
  job: "记者",
  attributes: {str:40,dex:70,con:60,app:50,pow:60,siz:50,edu:50,int:80,luc:58},
  deriveAttributes: {
    hp:{current:11,max:11},
    mp:{current:12,max:12},
    sanity:{current:60,max:99,start:60}
  },
  battleAttributes:{db:"0",build:0,mov:8},
  pointValues:{jobPoints:45,interestPoints:0},
  skillGroups:{
    special:[{name:"克苏鲁神话",base:0,job:0,interest:0,growth:3}],
    explore:[{name:"侦查",base:25,job:45,interest:0,growth:0}]
  },
  stories:{desc:"测试背景"},
  assets:{},weapons:[],characterStatus:{}
};

export const showall = `Test Investigator
🟥STR: 40 🟧DEX: 70 🟨CON: 60 🟫APP: 50
🟥POW: 60 🟧SIZ: 50 🟨EDU: 50 🟫INT: 80
🟥HP: 11/11 🟧MP: 12/12 🟨SAN: 60 🟫SAN上限: 99
🟥SAN初始: 60 🟧幸运: 58 🟨DB: 0 🟫Build: 0
🟥MOV: 8 🟧st克苏鲁神话: 3 🟨st侦查: 75
-------
🔵侦查: cc {st侦查} 侦查
-------
职业: 记者
背景故事: 测试背景
-------`;
