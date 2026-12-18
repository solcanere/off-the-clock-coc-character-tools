  const replies={
    look:'KP：封面只贴着一张写着日期的便签，日期是2001年9月5日。（因为它就在你眼前，所以不需要掷骰就可以看到）',
    ask:'KP：管理员说，那位客人似乎走得匆忙，可能是把笔记落下了。（取决于NPC的态度和询问内容，也有可能需要掷骰才能继续对话）',
    leave:'KP：你没有碰笔记本，而是留意到活动室中还有三张桌子和两个书架。（你可以选择自己想做的行动，不必一定要调查笔记本）'
  };
  const characteristics=[['STR','力量'],['CON','体质'],['SIZ','体型'],['DEX','敏捷'],['APP','外貌'],['INT','智力'],['EDU','教育'],['POW','意志']];
  const presets={
    investigation:{STR:40,CON:60,SIZ:50,DEX:50,APP:50,INT:80,EDU:70,POW:60},
    social:{STR:40,CON:50,SIZ:50,DEX:50,APP:80,INT:60,EDU:60,POW:70},
    practical:{STR:60,CON:60,SIZ:50,DEX:80,APP:40,INT:70,EDU:50,POW:50}
  };

export { replies, characteristics, presets };
