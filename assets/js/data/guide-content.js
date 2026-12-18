  const replies={
    look:'KP：封面只有一张写着日期的便签。它就在你眼前，不需要掷骰。',
    ask:'KP：管理员说，他看到一位戴帽子的客人。你可以继续问更具体的事情。',
    leave:'KP：你没有碰笔记本，留意起活动室中其他东西。你可以选择自己的行动，不必一定调查它。'
  };
  const characteristics=[['STR','力量'],['CON','体质'],['SIZ','体型'],['DEX','敏捷'],['APP','外貌'],['INT','智力'],['EDU','教育'],['POW','意志']];
  const presets={
    investigation:{STR:40,CON:60,SIZ:50,DEX:50,APP:50,INT:80,EDU:70,POW:60},
    social:{STR:40,CON:50,SIZ:50,DEX:50,APP:80,INT:60,EDU:60,POW:70},
    practical:{STR:60,CON:60,SIZ:50,DEX:80,APP:40,INT:70,EDU:50,POW:50}
  };

export { replies, characteristics, presets };
