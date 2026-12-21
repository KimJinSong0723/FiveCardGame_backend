const express=require('express');
const app=express();
const path=require('path');
const fs=require('fs');
const options = {
    key: fs.readFileSync("server.key"),
    cert: fs.readFileSync("server.cert"),
};

const server=require('https').createServer(options, app);
const io=require('socket.io')(server);
const jwt=require('jsonwebtoken');
app.use(express.static('./build'));
app.get("/ready",(req,res)=>{
  res.sendFile(path.join(__dirname,'build','index.html'));
})
app.get("/main",(req,res)=>{
  res.sendFile(path.join(__dirname,'build','index.html'));
})
let cardmaker=[];//카드중복방지
let cardonebyone={};//{'server':{'ID':[],'ID':[],}}
let createdlist=[];//목록
let logedusers={};//{'server':[{ID:'',checked:'',score:''}]}
let userinfo={};//{'socket.id';{ID:'',server:''}}
let socket_ID=new Map();
let playcheck={};//5개의 주패 받아 처리.
let order={};//앉은순서{server:[]}
let lostscore={};//경기중 먹힌 점수
let score={};//판부르기요청사람(확정안됨)ID,score(75-100)
let buyeduser={};//부른사람(확정됨);// {'server':'ID'}---------
let maincard={}//주패;{'server':''}
let partner={};//편;{'server':{ID:'ss', card:''}}
let below4={};//밑장{'server':['','']}
let allcard=[];
let blockcheck={};//까기처리 {server:{'ID':[1,2,3,2,2],}
let cardsendcount={};
let playcount={};
let ordernew={};
let viewers={};
let chungcheck={};
let buyedusersforfivecheck={};

    let listsortreverse=new Map()//reverse of listsort
    let listsort=new Map();//정렬 
    let listsortaftercall=new Map();//for playcheck//
    let listforfront=new Map();;//주패분류 주패 공병 하트...
    let j=1;
    let jreverse=1;
    listsort.set(`0${j++}`,`0-1`);
    listsort.set(`0${j++}`,`0-2`);
    listsort.set(`0${j++}`,`1-1`);
    listsortreverse.set(`0-1`, jreverse++);
    listsortreverse.set(`0-2`,jreverse++);
    listsortreverse.set(`1-1`,jreverse++);
    allcard.push(`0-1`);
    allcard.push(`0-2`);
    allcard.push(`1-1`);
    for(let i=1;i<=4;i++){
        listsort.set(`0${j++}`,`2-${i}`);
         listsortreverse.set(`2-${i}`,jreverse++);
        allcard.push(`2-${i}`);
    }
    for(let k=1;k<=4;k++){
       if(k!=1) {
        if(j<10)    listsort.set(`0${j++}`,`${1}-${k}`);
         else listsort.set(`${j++}`,`${1}-${k}`);
        listsortreverse.set(`${1}-${k}`,jreverse++);
        allcard.push(`${1}-${k}`);
       }
    for(let i=13;i>=3;i--){
        listsortreverse.set(`${i}-${k}`,jreverse++);
        if(j<10) listsort.set(`0${j++}`,`${i}-${k}`);//8-18,19-30,31-42,43-54
           else listsort.set(`${j++}`,`${i}-${k}`);
        allcard.push(`${i}-${k}`);
     }   
    }
 

let key="EAST_WEST_HOME_BEST";
io.on('connect',(socket)=>{
  socket.emit('connectevent','');
  socket.on('thinking',(data)=>{
    socket.emit('thinking',data);
    socket.broadcast.to(data.server).emit('thinking',data);
  })
  socket.on('emoji',(data)=>{
    socket.emit('emoji',data);
    socket.broadcast.to(data.server).emit('emoji',data);
  })
  socket.on('created_list',()=>{
      for(let i=0;i<createdlist.length;i++){
        let ID=createdlist[i].ID;
        createdlist[i].Users=logedusers[ID].length;
    }
            socket.emit('created',createdlist);
    })
  socket.on('createnewroom',(data)=>{
    let check=0;
      for(let i=0;i<createdlist.length;i++){
        if(createdlist[i].ID==data) {
          check=1;
          break;
        }
      }
      if(check==0){
        socket.emit('creatednewroomres',{message:"success"});
        const token=jwt.sign({
            ID:data,
            server:data
        },key,{
            expiresIn:'5h'
        });
        createdlist.push({ID:data,Users:1});
        logedusers[data]=[];
        logedusers[data].push({ID:data,checked:'0'});
        socket.emit('receiveTK',token);
        userinfo[socket.id]=[{ID:data, server:data}];
        socket_ID.set(data,socket.id);
        socket.broadcast.emit('created',createdlist);
        socket.join(data);
      }
      else socket.emit('creatednewroomres',{message:"fail"});
    })
  socket.on('checkclick',(data)=>{
     
        for(let i=0;i<logedusers[data.server].length;i++){
            if(logedusers[data.server][i].ID==data.ID) {
                if(logedusers[data.server][i].checked=='1')
                    logedusers[data.server][i].checked='0';
                 else logedusers[data.server][i].checked='1';
                break;
            }
        }
        socket.emit('roomusers',logedusers[data.server]);
         socket.broadcast.to(data.server).emit('roomusers',logedusers[data.server]);
    })
  socket.on('loginroom',(data)=>{
        if(logedusers[data.server].length>=5) {
            let check=0;
          for(let i=0;i<logedusers[data.server].length;i++){
            if(logedusers[data.server][i].ID==data.login){
                check=1;
                break;
            }
          }
          if(check==0){
          socket.emit('failloginroom',{message:'fail'});
      if(!viewers[data.server]) viewers[data.server]=[];
        viewers[data.server].push(data.login);
         socket.join(data.server);
         socket.broadcast.to(data.server).emit('viewernew',data.login);
        const token=jwt.sign({
            ID:data.login,
            server:data.server
        },key,{
            expiresIn:'5h'
        });
          socket.emit('receiveTK',token);
      }
      }
        else {
          let check=0;
          for(let i=0;i<logedusers[data.server].length;i++){
            if(logedusers[data.server][i].ID==data.login){
                check=1;
                break;
            }
          }
          if(check==0){
    
        socket.emit('failloginroom',{message:'success'});
        socket.join(data.server);
        const token=jwt.sign({
            ID:data.login,
            server:data.server
        },key,{
            expiresIn:'5h'
        });
        userinfo[socket.id]=[{ID:data.login, server:data.server}];
        socket_ID.set(data.login,socket.id);
        logedusers[data.server].push({ID:data.login,checked:'0'});
        socket.emit('receiveTK',token);
        socket.broadcast.to(data.server).emit('loginnewuser', (logedusers[data.server]));
        for(let i=0;i<createdlist.length;i++){
        let ID=createdlist[i].ID;
        createdlist[i].Users=logedusers[ID].length;
        }
    
        socket.broadcast.emit('created',createdlist);
  }
  else socket.emit('failloginroom',{message:'repeat'});
    }
       
    })
  socket.on('startgamereal',(server)=>{
        if(score[server].score==100){
            socket.emit('startcard_partner',score[server].score);
        }
        else {socket.broadcast.to(server).emit('startgamereal',"");
          socket.emit('startgamereal',"");
        }
    })
  socket.on('roomusersreq',(server)=>{
         socket.emit('roomusers',logedusers[server]);
    })
  socket.on('blockself',(data)=>{
     
      let score1=score[data.server].score;
        for(let i=0;i<5;i++){
           if( logedusers[data.server][i].ID==data.ID){
            let score= logedusers[data.server][i].score;
            score=score-score1;//점수시정 이전판의 점수기록 지우기
            
            logedusers[data.server][i].score=Number(score);
            break;
           }
        }
        socket.broadcast.to(data.server).emit('blockself',{ID:data.ID,list:logedusers[data.server],score:score[data.server].score});
        socket.emit('blockself',{ID:data.ID,list:logedusers[data.server],score:score[data.server].score});
        score[data.server]="";
                      const restart=()=>{
                           buyedusersforfivecheck[data.server]=[];
            order[data.server]=[];
            ordernew[data.server].splice(5,0,ordernew[data.server][0]);
            ordernew[data.server].splice(0,1);
            for(let i=0;i<5;i++){
                order[data.server][i]=ordernew[data.server][i];
            }
                cardmaker=[];
             let list=[[],[],[],[],[]];
                    for(let i=0;i<5;i++){
                    while(list[i].length<10){
                    let a=Math.ceil(54*Math.random());
                    let card;
                    if(a<10){
                    card=listsort.get(`0${a}`);
                    }
                    else card=listsort.get(`${a}`);
                 
                    if(list[i].indexOf(card)<0 && cardmaker.indexOf(card)<0){
                      list[i].push(card);
                      cardmaker.push(card);
                        }
                    }
                }
                below4[data.server]=[];
                for(let i=0;i<54;i++){
                    if(cardmaker.indexOf(allcard[i])<0)
                        below4[data.server].push(allcard[i]);
                }
                    playcount[data.server]=playcount[data.server]+1;
            socket.emit('fivechange',playcount[data.server]);
            socket.broadcast.to(data.server).emit('fivechange',playcount[data.server]);
                setTimeout(()=>{
                  
                      blockcheck[data.server]={};
                      for(let i=0;i<5;i++){
                    blockcheck[data.server][order[data.server][i]]=[0,0,0,0,0];
                    for(let j=0;j<10;j++){
                       if(listsortreverse.get(list[i][j])>=1 && listsortreverse.get(list[i][j])<=7) {
                         let num= blockcheck[data.server][order[data.server][i]][0];
                         num++;
                         blockcheck[data.server][order[data.server][i]][0]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=8 && listsortreverse.get(list[i][j])<=18) {
                         let num= blockcheck[data.server][order[data.server][i]][1];
                         num++;
                         blockcheck[data.server][order[data.server][i]][1]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=19 && listsortreverse.get(list[i][j])<=30) {
                         let num= blockcheck[data.server][order[data.server][i]][2];
                         num++;
                         blockcheck[data.server][order[data.server][i]][2]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=31 && listsortreverse.get(list[i][j])<=42) {
                         let num= blockcheck[data.server][order[data.server][i]][3];
                         num++;
                         blockcheck[data.server][order[data.server][i]][3]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=43 && listsortreverse.get(list[i][j])<=54) {
                         let num= blockcheck[data.server][order[data.server][i]][4];
                         num++;
                         blockcheck[data.server][order[data.server][i]][4]=num;
                       }
                    }
                }
                    if(socket.id==socket_ID.get(order[data.server][0])) socket.emit('startcall',"");
                     else socket.to(socket_ID.get(order[data.server][0])).emit('startcall',"");
                    cardonebyone[data.server]={};
                    for(let i=0;i<5;i++){
               
                    cardonebyone[data.server][order[data.server][i]]=list[i];
                    let id=socket_ID.get(order[data.server][i]);
                    if(id==socket.id) socket.emit('cardlist',list[i]);
                    else socket.to(id).emit('cardlist',list[i]);
                    }

        },200);
           }
             
                 if(playcount[data.server]%5==0){
            let list=[];
            for(let i=0;i<5;i++){
                if(buyedusersforfivecheck[data.server].indexOf(order[data.server][i])<0)
                    for(let j=0;j<5;j++)
                     if(logedusers[data.server][j].ID==order[data.server][i]){
                        list.push(order[data.server][i]);
                        logedusers[data.server][j].score=logedusers[data.server][j].score-50;
                        break;
                     }
            }
            socket.broadcast.to(data.server).emit('fivedecision',{list:list,score:logedusers[data.server]});
            socket.emit('fivedecision',{list:list,score:logedusers[data.server]});
             setTimeout(restart,4000);
           }
           else setTimeout(restart,2000);
       
        
    })
  socket.on('startgame',async (data)=>{
        if(logedusers[data].length=='5'){
            if(logedusers[data][0].checked=='1' && logedusers[data][1].checked=='1' && logedusers[data][2].checked=='1' && logedusers[data][3].checked=='1' && logedusers[data][4].checked=='1'){
               playcount[data]=0;
               chungcheck[data]=[];
               buyedusersforfivecheck[data]=[];
                order[data]=[];
                ordernew[data]=[];
            for(let i=0;i<5;i++){
                order[data][i]=logedusers[data][i].ID;
                ordernew[data][i]=logedusers[data][i].ID;
                logedusers[data][i].score=0;
            }
                cardmaker=[];
             let list=[[],[],[],[],[]];
                    for(let i=0;i<5;i++){
                    while(list[i].length<10){
                    let a=Math.ceil(54*Math.random());
                    let card;
                    if(a<10){
                    card=listsort.get(`0${a}`);
                    }
                    else card=listsort.get(`${a}`);
                 
                    if(list[i].indexOf(card)<0 && cardmaker.indexOf(card)<0){
                      list[i].push(card);
                      cardmaker.push(card);
                        }
                    }
                }
                below4[data]=[];
                for(let i=0;i<54;i++){
                    if(cardmaker.indexOf(allcard[i])<0)
                        below4[data].push(allcard[i]);
                }
                setTimeout(()=>{
                    // console.log(userinfo);
                      blockcheck[data]={};
                      for(let i=0;i<5;i++){
                    blockcheck[data][order[data][i]]=[0,0,0,0,0];
                    for(let j=0;j<10;j++){
                       if(listsortreverse.get(list[i][j])>=1 && listsortreverse.get(list[i][j])<=7) {
                         let num= blockcheck[data][order[data][i]][0];
                         num++;
                         blockcheck[data][order[data][i]][0]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=8 && listsortreverse.get(list[i][j])<=18) {
                         let num= blockcheck[data][order[data][i]][1];
                         num++;
                         blockcheck[data][order[data][i]][1]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=19 && listsortreverse.get(list[i][j])<=30) {
                         let num= blockcheck[data][order[data][i]][2];
                         num++;
                         blockcheck[data][order[data][i]][2]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=31 && listsortreverse.get(list[i][j])<=42) {
                         let num= blockcheck[data][order[data][i]][3];
                         num++;
                         blockcheck[data][order[data][i]][3]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=43 && listsortreverse.get(list[i][j])<=54) {
                         let num= blockcheck[data][order[data][i]][4];
                         num++;
                         blockcheck[data][order[data][i]][4]=num;
                       }
                    }
                }
                    socket.broadcast.to(data).emit('userlist',logedusers[data]);
                    socket.emit('userlist',logedusers[data]);
                    socket.emit('startcall',"");
                    cardonebyone[data]={};
                    for(let i=0;i<5;i++){
                  
                    cardonebyone[data][order[data][i]]=list[i];
                    let id=socket_ID.get(order[data][i]);
                    if(id==socket.id) socket.emit('cardlist',list[i]);
                    else socket.to(id).emit('cardlist',list[i]);
                    }

        },500);
       socket.broadcast.to(data).emit('startgame',"");
       socket.emit('startgame',"");
        }
        else socket.emit('failstartgame',{message:'checked'});
    }
        else socket.emit('failstartgame',{message:'users'});
    })
  socket.on('wishcall',(data)=>{
       
        if(!score[data.server])  score[data.server]={ID:data.ID, score:Number(data.score)};
        else if(data.score-score[data.server].score>0)
        score[data.server]={ID:data.ID, score:Number(data.score)};
        let mine=order[data.server].indexOf(data.ID);
         socket.broadcast.to(data.server).emit('calledyes',{ID:data.ID,score:Number(data.score)});
        console.log(mine);
        if(mine==4 || data.score=='100'){
            if(!score[data.server]) {
                let lis=[];
                for(let i=0;i<5;i++){
                   if(blockcheck[data.server][logedusers[data.server][i].ID][0]>=2){
                    for(let j=1;j<=5;j++){
                    if(blockcheck[data.server][logedusers[data.server][i].ID][j]>=3){
                        lis.push(logedusers[data.server][i].ID);
                        let score=logedusers[data.server][i].score;
                        score-=50;
                        logedusers[data.server][i].score=Number(score);
                        break;
                    }
                }
                   } 
                }
               
                socket.broadcast.to(data.server).emit('block',{list:logedusers[data.server],blocked:lis});
                socket.emit('block',{list:logedusers[data.server],blocked:lis});
                           const restart=()=>{
                            buyedusersforfivecheck[data.server]=[];
            order[data.server]=[];
            ordernew[data.server].splice(5,0,ordernew[data.server][0]);
            ordernew[data.server].splice(0,1);
            for(let i=0;i<5;i++){
                order[data.server][i]=ordernew[data.server][i];
            }
                cardmaker=[];
             let list=[[],[],[],[],[]];
                    for(let i=0;i<5;i++){
                    while(list[i].length<10){
                    let a=Math.ceil(54*Math.random());
                    let card;
                    if(a<10){
                    card=listsort.get(`0${a}`);
                    }
                    else card=listsort.get(`${a}`);
                 
                    if(list[i].indexOf(card)<0 && cardmaker.indexOf(card)<0){
                      list[i].push(card);
                      cardmaker.push(card);
                        }
                    }
                }
                below4[data.server]=[];
                for(let i=0;i<54;i++){
                    if(cardmaker.indexOf(allcard[i])<0)
                        below4[data.server].push(allcard[i]);
                }
                    playcount[data.server]=playcount[data.server]+1;
            socket.emit('fivechange',playcount[data.server]);
            socket.broadcast.to(data.server).emit('fivechange',playcount[data.server]);
                setTimeout(()=>{
                  
                      blockcheck[data.server]={};
                      for(let i=0;i<5;i++){
                    blockcheck[data.server][order[data.server][i]]=[0,0,0,0,0];
                    for(let j=0;j<10;j++){
                       if(listsortreverse.get(list[i][j])>=1 && listsortreverse.get(list[i][j])<=7) {
                         let num= blockcheck[data.server][order[data.server][i]][0];
                         num++;
                         blockcheck[data.server][order[data.server][i]][0]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=8 && listsortreverse.get(list[i][j])<=18) {
                         let num= blockcheck[data.server][order[data.server][i]][1];
                         num++;
                         blockcheck[data.server][order[data.server][i]][1]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=19 && listsortreverse.get(list[i][j])<=30) {
                         let num= blockcheck[data.server][order[data.server][i]][2];
                         num++;
                         blockcheck[data.server][order[data.server][i]][2]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=31 && listsortreverse.get(list[i][j])<=42) {
                         let num= blockcheck[data.server][order[data.server][i]][3];
                         num++;
                         blockcheck[data.server][order[data.server][i]][3]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=43 && listsortreverse.get(list[i][j])<=54) {
                         let num= blockcheck[data.server][order[data.server][i]][4];
                         num++;
                         blockcheck[data.server][order[data.server][i]][4]=num;
                       }
                    }
                }

                      if(socket.id==socket_ID.get(order[data.server][0])) socket.emit('startcall',"");
                     else socket.to(socket_ID.get(order[data.server][0])).emit('startcall',"");
                    cardonebyone[data.server]={};
                    for(let i=0;i<5;i++){
               
                    cardonebyone[data.server][order[data.server][i]]=list[i];
                    let id=socket_ID.get(order[data.server][i]);
                    if(id==socket.id) socket.emit('cardlist',list[i]);
                    else socket.to(id).emit('cardlist',list[i]);
                    }

        },200);
           }
             
                 if(playcount[data.server]%5==0){
            let list=[];
            for(let i=0;i<5;i++){
                if(buyedusersforfivecheck[data.server].indexOf(order[data.server][i])<0)
                    for(let j=0;j<5;j++)
                     if(logedusers[data.server][j].ID==order[data.server][i]){
                        list.push(order[data.server][i]);
                        logedusers[data.server][j].score=logedusers[data.server][j].score-50;
                        break;
                     }
            }
            socket.broadcast.to(data.server).emit('fivedecision',{list:list,score:logedusers[data.server]});
            socket.emit('fivedecision',{list:list,score:logedusers[data.server]});
             setTimeout(restart,4000);
           }
           else setTimeout(restart,2000);
       

            }
            else {
              
        let id=socket_ID.get(score[data.server].ID);
        if(data.score=='100'){
          socket.emit('event','100');
          socket.broadcast.to(data.server).emit('event','100');
        score[data.server]={ID:data.ID, score:Number(data.score)};
        socket.emit('belowsend100',below4[data.server]);
        }
        else {
        if(id==socket.id) socket.emit('startcard_partner',score[data.server].score);
        else socket.to(id).emit('startcard_partner',score[data.server].score);
        }
        if(buyedusersforfivecheck[data.server].indexOf(buyeduser[data.server])<0) 
            buyedusersforfivecheck[data.server].push(buyeduser[data.server]);
        buyeduser[data.server]=score[data.server].ID;
        socket.broadcast.to(data.server).emit('buyedusershow',score[data.server].ID);
        socket.emit('buyedusershow',score[data.server].ID);

            }
    }
        else {
        let id=socket_ID.get(order[data.server][(mine+1)%5]);
        socket.to(id).emit('startcall',(score[data.server].score));
        }
    })
  socket.on('passcall',(data)=>{
        let mine=order[data.server].indexOf(data.ID);
        socket.broadcast.to(data.server).emit('calledno',data.ID);
          console.log(mine);
    if(mine==4){
        if(!score[data.server]) {
                   let lis=[];
                for(let i=0;i<5;i++){
                   if(blockcheck[data.server][logedusers[data.server][i].ID][0]>=2){
                    for(let j=1;j<=5;j++){
                    if(blockcheck[data.server][logedusers[data.server][i].ID][j]>=3){
                        lis.push(logedusers[data.server][i].ID);
                        let score=logedusers[data.server][i].score;
                        score-=50;
                        logedusers[data.server][i].score=Number(score);
                        break;
                    }
                }
                   } 
                }
                
                socket.broadcast.to(data.server).emit('block',{list:logedusers[data.server],blocked:lis});
                socket.emit('block',{list:logedusers[data.server],blocked:lis});
                    const restart=()=>{
                           buyedusersforfivecheck[data.server]=[];
            order[data.server]=[];
            ordernew[data.server].splice(5,0,ordernew[data.server][0]);
            ordernew[data.server].splice(0,1);
            for(let i=0;i<5;i++){
                order[data.server][i]=ordernew[data.server][i];
            }
                cardmaker=[];
             let list=[[],[],[],[],[]];
                    for(let i=0;i<5;i++){
                    while(list[i].length<10){
                    let a=Math.ceil(54*Math.random());
                    let card;
                    if(a<10){
                    card=listsort.get(`0${a}`);
                    }
                    else card=listsort.get(`${a}`);
                 
                    if(list[i].indexOf(card)<0 && cardmaker.indexOf(card)<0){
                      list[i].push(card);
                      cardmaker.push(card);
                        }
                    }
                }
                below4[data.server]=[];
                for(let i=0;i<54;i++){
                    if(cardmaker.indexOf(allcard[i])<0)
                        below4[data.server].push(allcard[i]);
                }
                    playcount[data.server]=playcount[data.server]+1;
            socket.emit('fivechange',playcount[data.server]);
            socket.broadcast.to(data.server).emit('fivechange',playcount[data.server]);
                setTimeout(()=>{
                  
                      blockcheck[data.server]={};
                      for(let i=0;i<5;i++){
                    blockcheck[data.server][order[data.server][i]]=[0,0,0,0,0];
                    for(let j=0;j<10;j++){
                       if(listsortreverse.get(list[i][j])>=1 && listsortreverse.get(list[i][j])<=7) {
                         let num= blockcheck[data.server][order[data.server][i]][0];
                         num++;
                         blockcheck[data.server][order[data.server][i]][0]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=8 && listsortreverse.get(list[i][j])<=18) {
                         let num= blockcheck[data.server][order[data.server][i]][1];
                         num++;
                         blockcheck[data.server][order[data.server][i]][1]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=19 && listsortreverse.get(list[i][j])<=30) {
                         let num= blockcheck[data.server][order[data.server][i]][2];
                         num++;
                         blockcheck[data.server][order[data.server][i]][2]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=31 && listsortreverse.get(list[i][j])<=42) {
                         let num= blockcheck[data.server][order[data.server][i]][3];
                         num++;
                         blockcheck[data.server][order[data.server][i]][3]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=43 && listsortreverse.get(list[i][j])<=54) {
                         let num= blockcheck[data.server][order[data.server][i]][4];
                         num++;
                         blockcheck[data.server][order[data.server][i]][4]=num;
                       }
                    }
                }

                      if(socket.id==socket_ID.get(order[data.server][0])) socket.emit('startcall',"");
                     else socket.to(socket_ID.get(order[data.server][0])).emit('startcall',"");
                    cardonebyone[data.server]={};
                    for(let i=0;i<5;i++){
               
                    cardonebyone[data.server][order[data.server][i]]=list[i];
                    let id=socket_ID.get(order[data.server][i]);
                    if(id==socket.id) socket.emit('cardlist',list[i]);
                    else socket.to(id).emit('cardlist',list[i]);
                    }

        },200);
           }
             
                 if(playcount[data.server]%5==0){
            let list=[];
            for(let i=0;i<5;i++){
                if(buyedusersforfivecheck[data.server].indexOf(order[data.server][i])<0)
                    for(let j=0;j<5;j++)
                     if(logedusers[data.server][j].ID==order[data.server][i]){
                        list.push(order[data.server][i]);
                        logedusers[data.server][j].score=logedusers[data.server][j].score-50;
                        break;
                     }
            }
            socket.broadcast.to(data.server).emit('fivedecision',{list:list,score:logedusers[data.server]});
            socket.emit('fivedecision',{list:list,score:logedusers[data.server]});
             setTimeout(restart,4000);
           }
           else setTimeout(restart,2000);
       

        }
        else {
        let id=socket_ID.get(score[data.server].ID);
           if(score[data.server].score==100){
                socket.emit('event','100');
          socket.broadcast.to(data.server).emit('event','100');
             if(id==socket.id) socket.emit('belowsend100',below4[data.server]);
        else socket.to(id).emit('belowsend100',below4[data.server]);
        }
        else {
        if(id==socket.id) socket.emit('startcard_partner',score[data.server].score);
        else socket.to(id).emit('startcard_partner',score[data.server].score);
        buyeduser[data.server]=score[data.server].ID;
        
      
        }
        socket.broadcast.to(data.server).emit('buyedusershow',score[data.server].ID);
        socket.emit('buyedusershow',score[data.server].ID);
    }
    }
    else {
        let id=socket_ID.get(order[data.server][(mine+1)%5]);
        if(score[data.server])
        socket.to(id).emit('startcall',(score[data.server].score));
        else  socket.to(id).emit('startcall',"");
    }
    })
    // socket.on('cardlistreq',()=>{
    //     let list=[[],[],[],[],[]];
    //     for(let i=0;i<5;i++)
    //     while(list[i].length<10){
    //     let a=Math.floor(14*Math.random());
    //     let b=Math.ceil(4*Math.random());
    //     if((a==0 && b==3) || (a==0 && b==4)) return;
    //     else   {
    //         if(list[i].indexOf(`${a}-${b}`)<0 && cardmaker.indexOf(`${a}-${b}`)<0){
    //                   list[i].push(`${a}-${b}`);
    //                   cardmaker.push(`${a}-${b}`);
    //         }
              
    //     }
    // }
    // console.log(list);
    // socket.emit('cardlist',list);
    // })
  socket.on('sendcard',(data)=>{
        if(order[data.server][0]==data.ID){
        cardsendcount[data.server]=cardsendcount[data.server]+1;
        let server=data.server;
        let ID=data.ID;
        let card=data.card;
        if(!playcheck[server]) playcheck[server]=[];
        if(data.card==partner[server].card){
                      socket.emit('partnershow',{ID:partner[server].ID});
                      socket.broadcast.to(server).emit('partnershow',{ID:partner[server].ID});
        }
        if(playcheck[server].indexOf({ID:ID,card:card})<0){
                  playcheck[server].push({ID:ID,card:card});
            if(playcheck[server].length!=1 && listforfront.get(playcheck[server][0].card)!=1 && listforfront.get(card)==1){
             socket.emit('failsendcard',{message:'chung',card:data.card});
             chungcheck[server].push({ID:ID,card:card});
                           if(chungcheck[server].length==1) {
                            socket.emit('event',"chung");
                            socket.broadcast.to(server).emit('event',"chung");
                           }
                           else if(chungcheck[server].length>=2){
                             socket.emit('event',"doublechung");
                            socket.broadcast.to(server).emit('event',"doublechung");
                           }
        }
        else {
        socket.broadcast.to(server).emit('receivecard',{card,ID});
        socket.emit('failsendcard',{message:'success',card:data.card});
        }
        if(playcheck[server].length==1){
          if(listforfront.get(playcheck[server][0].card)==1){
            socket.emit('event','maincard');
            socket.broadcast.to(server).emit('event','maincard');
          }
            socket.emit('firstcard',listforfront.get(playcheck[server][0].card));
            socket.broadcast.to(server).emit('firstcard',listforfront.get(playcheck[server][0].card));
        }

        else if(playcheck[server].length==5){
            let scoreready=0;
            for(let i=0;i<5;i++){
                  if(playcheck[server][i].card[0]==5) scoreready+=5;
                  else if(playcheck[server][i].card[0]==1 && playcheck[server][i].card[1]==0) scoreready+=10;
                  else if(playcheck[server][i].card[0]==1 && playcheck[server][i].card[1]==3) scoreready+=10;
            }
          if(chungcheck[server].length!=0){
            socket.emit('chungshow',chungcheck[server]);
            socket.broadcast.to(server).emit('chungshow',chungcheck[server]);
          }
           chungcheck[server]=[];
            let checkwin=[];
            let or100=0;
            for(let i=0;i<5;i++){
                if(listforfront.get(playcheck[server][i].card)==1 || listforfront.get(playcheck[server][i].card)==listforfront.get(playcheck[server][0].card))
                checkwin.push( Number(listsortaftercall.get(playcheck[server][i].card)));
            }
            console.log(playcheck[server]);
            console.log(checkwin);
            checkwin.sort((a, b)=>{return a - b});
            console.log(checkwin);
            
                for(let i=0;i<5;i++){
                    if(listsortaftercall.get(playcheck[server][i].card)==checkwin[0]){
                      
                        if(playcheck[server][i].ID==buyeduser[server]){
                            //그냥처리
                            socket.emit('passone',{score:0});
                            socket.broadcast.to(data.server).emit('passone',{score:0});
                             while(order[data.server][0]!=buyeduser[server]){
                            order[data.server].splice(5,0,order[data.server][0]);
                            order[data.server].splice(0,1);
                          }
                         
                        }
                        else if(partner[server].ID && playcheck[server][i].ID==partner[server].ID){
                            //편알림 편에게 선주기
                          
                            socket.emit('partnershow',{ID:partner[server].ID});
                            socket.broadcast.to(server).emit('partnershow',{ID:partner[server].ID});
                            socket.emit('passone',{score:0});
                            socket.broadcast.to(data.server).emit('passone',{score:0});
                          while(order[data.server][0]!=partner[server].ID){
                            order[data.server].splice(5,0,order[data.server][0]);
                            order[data.server].splice(0,1);
                          }
                         
                            
                        }
                        else {
                            if(score[server].score==100){
                           if(scoreready!=0){
                            socket.emit('passone',{score:scoreready});
                            socket.broadcast.to(data.server).emit('passone',{score:scoreready});
                                or100=1;
                                score[data.server]="";

                            socket.emit('passone',{score:scoreready});
                            socket.broadcast.to(data.server).emit('passone',{score:scoreready});
                             for(let j=0;j<5;j++){
                                if(logedusers[server][j].ID!=buyeduser[server] && logedusers[server][j].ID!=partner[server].ID){                                  
                                    }
                                else{ if(logedusers[server][j].ID==buyeduser[server]) logedusers[server][j].score=logedusers[server][j].score-200;
                                if(logedusers[server][j].ID==partner[server].ID || !partner[server].ID) logedusers[server][j].score=logedusers[server][j].score-100;
                                }
                                }
                             
            socket.emit('finishone',logedusers);
            socket.broadcast.to(server).emit('finishone',logedusers);
            cardsendcount[server]=0;
            lostscore[server]=0;
            playcount[server]=playcount[server]+1;
            socket.emit('fivechange',playcount[server]);
            socket.broadcast.to(server).emit('fivechange',playcount[server]);
           const restart=()=>{ 
               buyedusersforfivecheck[data.server]=[];
            order[server]=[];
            ordernew[server].splice(5,0,ordernew[data.server][0]);
            ordernew[data.server].splice(0,1);
            for(let i=0;i<5;i++){
                order[server][i]=ordernew[server][i];
            }
        
                cardmaker=[];
             let list=[[],[],[],[],[]];
                    for(let i=0;i<5;i++){
                    while(list[i].length<10){
                    let a=Math.ceil(54*Math.random());
                    let card;
                    if(a<10){
                    card=listsort.get(`0${a}`);
                    }
                    else card=listsort.get(`${a}`);
                    
                    if(list[i].indexOf(card)<0 && cardmaker.indexOf(card)<0){
                      list[i].push(card);
                      cardmaker.push(card);
                        }
                    }
                }
                below4[server]=[];
                for(let i=0;i<54;i++){
                    if(cardmaker.indexOf(allcard[i])<0)
                        below4[server].push(allcard[i]);
                }
                setTimeout(()=>{
                    // console.log(userinfo);
                      blockcheck[server]={};
                      for(let i=0;i<5;i++){
                    blockcheck[server][order[server][i]]=[0,0,0,0,0];
                    for(let j=0;j<10;j++){
                       if(listsortreverse.get(list[i][j])>=1 && listsortreverse.get(list[i][j])<=7) {
                         let num= blockcheck[server][order[server][i]][0];
                         num++;
                         blockcheck[server][order[server][i]][0]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=8 && listsortreverse.get(list[i][j])<=18) {
                         let num= blockcheck[server][order[server][i]][1];
                         num++;
                         blockcheck[server][order[server][i]][1]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=19 && listsortreverse.get(list[i][j])<=30) {
                         let num= blockcheck[server][order[server][i]][2];
                         num++;
                         blockcheck[server][order[server][i]][2]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=31 && listsortreverse.get(list[i][j])<=42) {
                         let num= blockcheck[server][order[server][i]][3];
                         num++;
                         blockcheck[server][order[server][i]][3]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=43 && listsortreverse.get(list[i][j])<=54) {
                         let num= blockcheck[server][order[server][i]][4];
                         num++;
                         blockcheck[server][order[server][i]][4]=num;
                       }
                    }
                }

                      if(socket.id==socket_ID.get(order[data.server][0])) socket.emit('startcall',"");
                     else socket.to(socket_ID.get(order[data.server][0])).emit('startcall',"");
                    cardonebyone[server]={};
                    for(let i=0;i<5;i++){
                   
                    cardonebyone[server][order[server][i]]=list[i];
                    let id=socket_ID.get(order[server][i]);
                    if(id==socket.id) socket.emit('cardlist',list[i]);
                    else socket.to(id).emit('cardlist',list[i]);
                    }

        },500);


    
           }    
           if(playcount[server]%5==0){
            let list=[];
            for(let i=0;i<5;i++){
                if(buyedusersforfivecheck[server].indexOf(order[server][i])<0)
                    for(let j=0;j<5;j++)
                     if(logedusers[server][j].ID==order[server][i]){
                        list.push(order[server][i]);
                        logedusers[server][j].score=logedusers[server][j].score-50;
                        break;
                     }
            }
            socket.broadcast.to(server).emit('fivedecision',{list:list,score:logedusers[server]});
            socket.emit('fivedecision',{list:list,score:logedusers[server]});
             setTimeout(restart,4000);
           }
           setTimeout(restart,2000);
                            }
                            else {
                           socket.emit('passone',{score:0});
                            socket.broadcast.to(data.server).emit('passone',{score:0});
                            //점수처리 먹힌점수 알림 
                          
                             while(order[data.server][0]!=playcheck[server][i].ID){
                            order[data.server].splice(5,0,order[data.server][0]);
                                order[data.server].splice(0,1);
                             }
                            }
                          }


                            else{
                            lostscore[server]=lostscore[server]+scoreready;
                            socket.emit('passone',{score:lostscore[server]});
                            socket.broadcast.to(data.server).emit('passone',{score:lostscore[server]});
                            //점수처리 먹힌점수 알림 
                          
                             while(order[data.server][0]!=playcheck[server][i].ID){
                            order[data.server].splice(5,0,order[data.server][0]);
                                order[data.server].splice(0,1);
                             }
                            }
                            
                        }
                        break;
                    }
                }
        if(cardsendcount[server]==50){
            if(score[server].score==100 && or100==0){
                 
                    for(let j=0;j<5;j++){
                                if(logedusers[server][j].ID!=buyeduser[server] && logedusers[server][j].ID!=partner[server].ID){
                                    }
                                    else{if(logedusers[server][j].ID==buyeduser[server]) logedusers[server][j].score=logedusers[server][j].score+300;
                                    if(logedusers[server][j].ID==partner[server].ID || !partner[server].ID) logedusers[server][j].score=logedusers[server][j].score+150;
                                  
                                    }
                    }
                    
            socket.emit('finishone',logedusers);
            socket.broadcast.to(server).emit('finishone',logedusers);
            cardsendcount[server]=0;
            lostscore[server]=0;
            or100=0;
            playcount[server]=playcount[server]+1;
            socket.emit('fivechange',playcount[server]);
            socket.broadcast.to(server).emit('fivechange',playcount[server]);
           const restart=()=>{ 
               buyedusersforfivecheck[data.server]=[];
            order[server]=[];
            ordernew[server].splice(5,0,ordernew[data.server][0]);
            ordernew[data.server].splice(0,1);
            for(let i=0;i<5;i++){
                order[server][i]=ordernew[server][i];
            }
        
                cardmaker=[];
             let list=[[],[],[],[],[]];
                    for(let i=0;i<5;i++){
                    while(list[i].length<10){
                    let a=Math.ceil(54*Math.random());
                    let card;
                    if(a<10){
                    card=listsort.get(`0${a}`);
                    }
                    else card=listsort.get(`${a}`);
                    
                    if(list[i].indexOf(card)<0 && cardmaker.indexOf(card)<0){
                      list[i].push(card);
                      cardmaker.push(card);
                        }
                    }
                }
                below4[server]=[];
                for(let i=0;i<54;i++){
                    if(cardmaker.indexOf(allcard[i])<0)
                        below4[server].push(allcard[i]);
                }
                setTimeout(()=>{
                    // console.log(userinfo);
                      blockcheck[server]={};
                      for(let i=0;i<5;i++){
                    blockcheck[server][order[server][i]]=[0,0,0,0,0];
                    for(let j=0;j<10;j++){
                       if(listsortreverse.get(list[i][j])>=1 && listsortreverse.get(list[i][j])<=7) {
                         let num= blockcheck[server][order[server][i]][0];
                         num++;
                         blockcheck[server][order[server][i]][0]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=8 && listsortreverse.get(list[i][j])<=18) {
                         let num= blockcheck[server][order[server][i]][1];
                         num++;
                         blockcheck[server][order[server][i]][1]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=19 && listsortreverse.get(list[i][j])<=30) {
                         let num= blockcheck[server][order[server][i]][2];
                         num++;
                         blockcheck[server][order[server][i]][2]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=31 && listsortreverse.get(list[i][j])<=42) {
                         let num= blockcheck[server][order[server][i]][3];
                         num++;
                         blockcheck[server][order[server][i]][3]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=43 && listsortreverse.get(list[i][j])<=54) {
                         let num= blockcheck[server][order[server][i]][4];
                         num++;
                         blockcheck[server][order[server][i]][4]=num;
                       }
                    }
                }

                      if(socket.id==socket_ID.get(order[data.server][0])) socket.emit('startcall',"");
                     else socket.to(socket_ID.get(order[data.server][0])).emit('startcall',"");
                    cardonebyone[server]={};
                    for(let i=0;i<5;i++){
                   
                    cardonebyone[server][order[server][i]]=list[i];
                    let id=socket_ID.get(order[server][i]);
                    if(id==socket.id) socket.emit('cardlist',list[i]);
                    else socket.to(id).emit('cardlist',list[i]);
                    }

        },500);


    
           }    
           if(playcount[server]%5==0){
            let list=[];
            for(let i=0;i<5;i++){
                if(buyedusersforfivecheck[server].indexOf(order[server][i])<0)
                    for(let j=0;j<5;j++)
                     if(logedusers[server][j].ID==order[server][i]){
                        list.push(order[server][i]);
                        logedusers[server][j].score=logedusers[server][j].score-50;
                        break;
                     }
            }
            socket.broadcast.to(server).emit('fivedecision',{list:list,score:logedusers[server]});
            socket.emit('fivedecision',{list:list,score:logedusers[server]});
             setTimeout(restart,4000);
           }
           setTimeout(restart,2000);
            }
            else if(lostscore[server]>=55){
            for(let j=0;j<5;j++){
                                if(logedusers[server][j].ID!=buyeduser[server] && logedusers[server][j].ID!=partner[server].ID){
                                    
                                            logedusers[server][j].score=logedusers[server][j].score+100;
                                  
                                    }
                                    else{ if(logedusers[server][j].ID==buyeduser[server]) logedusers[server][j].score=logedusers[server][j].score-100;
                                    if(logedusers[server][j].ID==partner[server].ID || !partner[server].ID) logedusers[server][j].score=logedusers[server][j].score-50;
                                    }
                                }

            }
            else if(lostscore[server]>(100-score[server].score)){
                 for(let i=0;i<5;i++)
                    if(listsortaftercall.get(playcheck[server][i].card)==checkwin[0]){
                        
                        if(playcheck[server][i].ID!=buyeduser[server] && playcheck[server][i].ID!=partner[server]){
                            if(listforfront.get(playcheck[server][i].card)==1){
                                for(let j=0;j<5;j++){
                                    if(logedusers[server][j].ID!=buyeduser[server] && logedusers[server][j].ID!=partner[server].ID){
                                        if(logedusers[server][j].ID==playcheck[server][i].ID)
                                            logedusers[server][j].score=logedusers[server][j].score+100;
                                        else logedusers[server][j].score=logedusers[server][j].score+50;
                                    }
                                    else{ if(logedusers[server][j].ID==buyeduser[server]) logedusers[server][j].score=logedusers[server][j].score-100;
                                     if(logedusers[server][j].ID==partner[server].ID || !partner[server].ID) logedusers[server][j].score=logedusers[server][j].score-50;
                                    }
                                }

                            }
                            else if(listforfront.get(playcheck[server][i].card)!=1){
                                 for(let j=0;j<5;j++){
                                    if(logedusers[server][j].ID!=buyeduser[server] && logedusers[server][j].ID!=partner[server].ID){
                                            logedusers[server][j].score=logedusers[server][j].score+lostscore[server];
                                    }
                                    else {if(logedusers[server][j].ID==buyeduser[server]) logedusers[server][j].score=logedusers[server][j].score-100;
                                      if(logedusers[server][j].ID==partner[server].ID || !partner[server].ID) logedusers[server][j].score=logedusers[server][j].score-50;
                                    }
                                }
                           
                            }
                        }
                        else {
                                for(let j=0;j<5;j++){
                                    if(logedusers[server][j].ID!=buyeduser[server] && logedusers[server][j].ID!=partner[server].ID){
                                            logedusers[server][j].score=logedusers[server][j].score+lostscore[server];
                                    }
                                    else {if(logedusers[server][j].ID==buyeduser[server]) logedusers[server][j].score=logedusers[server][j].score-score[server].score;
                                     if(logedusers[server][j].ID==partner[server].ID || !partner[server].ID) logedusers[server][j].score=logedusers[server][j].score-(Math.floor(score[server].score)-Math.floor(score[server].score)%5);
                                }
                              }

                        }
                        break;
                    }
               
            }
            else{
              if(lostscore[server]==0){
                for(let j=0;j<5;j++){

                                    if(logedusers[server][j].ID==buyeduser[server]) logedusers[server][j].score=logedusers[server][j].score+100;
                                    if(logedusers[server][j].ID==partner[server].ID) logedusers[server][j].score=logedusers[server][j].score+50;

              }
            }
                else {  for(let j=0;j<5;j++){

                                    if(logedusers[server][j].ID==buyeduser[server]) logedusers[server][j].score=logedusers[server][j].score+score[server].score;
                                    if(logedusers[server][j].ID==partner[server].ID) logedusers[server][j].score=logedusers[server][j].score+Math.floor(score[server].score/2)-Math.floor((score[server].score)/2)%5;
                  }
                }
            }
            score[data.server]="";

            socket.emit('finishone',logedusers);
            socket.broadcast.to(server).emit('finishone',logedusers);
            cardsendcount[server]=0;
            lostscore[server]=0;
            playcount[server]=playcount[server]+1;
            socket.emit('fivechange',playcount[server]);
            socket.broadcast.to(server).emit('fivechange',playcount[server]);
           const restart=()=>{ 
               buyedusersforfivecheck[data.server]=[];
            order[data.server]=[];
            ordernew[data.server].splice(5,0,ordernew[data.server][0]);
            ordernew[data.server].splice(0,1);
            for(let i=0;i<5;i++){
                order[data.server][i]=ordernew[data.server][i];
            }
        
                cardmaker=[];
             let list=[[],[],[],[],[]];
                    for(let i=0;i<5;i++){
                    while(list[i].length<10){
                    let a=Math.ceil(54*Math.random());
                    let card;
                    if(a<10){
                    card=listsort.get(`0${a}`);
                    }
                    else card=listsort.get(`${a}`);
                    
                    if(list[i].indexOf(card)<0 && cardmaker.indexOf(card)<0){
                      list[i].push(card);
                      cardmaker.push(card);
                        }
                    }
                }
                below4[server]=[];
                for(let i=0;i<54;i++){
                    if(cardmaker.indexOf(allcard[i])<0)
                        below4[server].push(allcard[i]);
                }
                setTimeout(()=>{
                    // console.log(userinfo);
                      blockcheck[server]={};
                      for(let i=0;i<5;i++){
                    blockcheck[server][order[server][i]]=[0,0,0,0,0];
                    for(let j=0;j<10;j++){
                       if(listsortreverse.get(list[i][j])>=1 && listsortreverse.get(list[i][j])<=7) {
                         let num= blockcheck[server][order[server][i]][0];
                         num++;
                         blockcheck[server][order[server][i]][0]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=8 && listsortreverse.get(list[i][j])<=18) {
                         let num= blockcheck[server][order[server][i]][1];
                         num++;
                         blockcheck[server][order[server][i]][1]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=19 && listsortreverse.get(list[i][j])<=30) {
                         let num= blockcheck[server][order[server][i]][2];
                         num++;
                         blockcheck[server][order[server][i]][2]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=31 && listsortreverse.get(list[i][j])<=42) {
                         let num= blockcheck[server][order[server][i]][3];
                         num++;
                         blockcheck[server][order[server][i]][3]=num;
                       }
                       else   if(listsortreverse.get(list[i][j])>=43 && listsortreverse.get(list[i][j])<=54) {
                         let num= blockcheck[server][order[server][i]][4];
                         num++;
                         blockcheck[server][order[server][i]][4]=num;
                       }
                    }
                }

                      if(socket.id==socket_ID.get(order[data.server][0])) socket.emit('startcall',"");
                     else socket.to(socket_ID.get(order[data.server][0])).emit('startcall',"");
                    cardonebyone[server]={};
                    for(let i=0;i<5;i++){
                   
                    cardonebyone[server][order[server][i]]=list[i];
                    let id=socket_ID.get(order[server][i]);
                    if(id==socket.id) socket.emit('cardlist',list[i]);
                    else socket.to(id).emit('cardlist',list[i]);
                    }

        },500);


    
           }    
           if(playcount[server]%5==0){
            let list=[];
            for(let i=0;i<5;i++){
                if(buyedusersforfivecheck[server].indexOf(order[server][i])<0)
                    for(let j=0;j<5;j++)
                     if(logedusers[server][j].ID==order[server][i]){
                        list.push(order[server][i]);
                        logedusers[server][j].score=logedusers[server][j].score-50;
                        break;
                     }
            }
            socket.broadcast.to(server).emit('fivedecision',{list:list,score:logedusers[server]});
            socket.emit('fivedecision',{list:list,score:logedusers[server]});
             setTimeout(restart,4000);
           }
           setTimeout(restart,2000);
        }
            playcheck[data.server]=[];
        }
        if(playcheck[server].length!=0){
        order[data.server].splice(5,0,order[data.server][0]);
        order[data.server].splice(0,1);
        }
      }



    }
      else  socket.emit('failsendcard',{message:'false'});

    })
  socket.on('finishcard_partner100',(data)=>{
           if(data.maincard.length==1){
    listforfront.set(`0-1`,1);
    listforfront.set(`0-2`,1);
    listforfront.set(`1-1`,1);

    for(let i=1;i<=4;i++){
        listforfront.set(`2-${i}`,1);
    }
       listforfront.set(data.maincard[0],1);
      for(let k=1;k<=4;k++){
       if(k!=1 && data.maincard[0]!=`${1}-${k}`) {
        listforfront.set(`${1}-${k}`,k+1);
       }
    for(let i=13;i>=3;i--){
        if(data.maincard[0]!=`${i}-${k}`)
        listforfront.set(`${i}-${k}`,k+1);//8-18,19-30,31-42,43-54
     }   
    }
        

    let jreverse=1;
    listsortaftercall.set(`0-1`,jreverse++);
    listsortaftercall.set(`0-2`,jreverse++);
    listsortaftercall.set(`1-1`,jreverse++);
    for(let i=1;i<=4;i++){
         listsortaftercall.set(`2-${i}`,jreverse);
    }
    jreverse++;
    listsortaftercall.set(data.maincard[0],jreverse++);
      for(let k=1;k<=4;k++){
       if(k!=1 && data.maincard[0]!=`${1}-${k}`) {
        listsortaftercall.set(`${1}-${k}`,jreverse++);
       }
    for(let i=13;i>=3;i--){
       if(data.maincard[0]!=`${i}-${k}`) listsortaftercall.set(`${i}-${k}`,jreverse++);
     }   
        }
        }
    else if(data.maincard.length==3){
    listforfront.set(`0-1`,1);
    listforfront.set(`0-2`,1);
    listforfront.set(`1-1`,1);

    for(let i=1;i<=4;i++){
        listforfront.set(`2-${i}`,1);
    }
         for(let i=0;i<3;i++){
        listforfront.set(data.maincard[i],1);
    }
      for(let k=1;k<=4;k++){

    for(let i=13;i>=3;i--){
       listforfront.set(`${i}-${k}`,k+1);//8-18,19-30,31-42,43-54
    }
}

           let jreverse=1;
    listsortaftercall.set(`0-1`,jreverse++);
    listsortaftercall.set(`0-2`,jreverse++);
    listsortaftercall.set(`1-1`,jreverse++);
    for(let i=1;i<=4;i++){
         listsortaftercall.set(`2-${i}`,jreverse);
    }
    jreverse++;
    for(let i=0;i<3;i++){
        listsortaftercall.set(data.maincard[i],jreverse);
    }
    jreverse++;
      for(let k=1;k<=4;k++){

    for(let i=13;i>=3;i--){
        listsortaftercall.set(`${i}-${k}`,jreverse++);
     }   
        }
    }
    else if(data.maincard.length==4){

    listforfront.set(`0-1`,1);
    listforfront.set(`0-2`,1);
    listforfront.set(`1-1`,1);

    for(let i=1;i<=4;i++){
        listforfront.set(`2-${i}`,1);
    }
         for(let i=0;i<4;i++){
        listforfront.set(data.maincard[i],1);
    }
       for(let k=1;k<=4;k++){
       if(k!=1 && data.maincard.indexOf(`1-${k}`)<0) {
        listforfront.set(`${1}-${k}`,k+1);
       }
    for(let i=13;i>=3;i--){
        if(data.maincard.indexOf(`${i}-${k}`)<0)
listforfront.set(`${i}-${k}`,k+1);//8-18,19-30,31-42,43-54
     }   
    }


   let jreverse=1;
    listsortaftercall.set(`0-1`,jreverse++);
    listsortaftercall.set(`0-2`,jreverse++);
    listsortaftercall.set(`1-1`,jreverse++);
    for(let i=1;i<=4;i++){
         listsortaftercall.set(`2-${i}`,jreverse);
    }
    jreverse++;
       for(let i=0;i<4;i++){
        if(data.maincard[i][0]==2) break;
        else listsortaftercall.set(data.maincard[i],jreverse);
    }
    jreverse++;
      for(let k=1;k<=4;k++){
       if(k!=1) {
        listsortaftercall.set(`${1}-${k}`,jreverse++);
       }
    for(let i=13;i>=3;i--){
       if(data.maincard[0][0]!=i) listsortaftercall.set(`${i}-${k}`,jreverse++);
     }   
        }
    }
    else if(data.maincard.length==11){

    listforfront.set(`0-1`,1);
    listforfront.set(`0-2`,1);
    listforfront.set(`1-1`,1);
     for(let i=1;i<=4;i++){
         listforfront.set(`2-${i}`,1);
    }
    for(let i=13;i>=3;i--){
       listforfront.set(`${i}-${1}`,1);
     }   
      for(let k=2;k<=4;k++){
        for(let i=13;i>=3;i--){
        listforfront.set(`${i}-${k}`,k+1);
     }   
     listforfront.set(`1-${k}`,k+1);
        }

            let jreverse=1;
    listsortaftercall.set(`0-1`,jreverse++);
    listsortaftercall.set(`0-2`,jreverse++);
    listsortaftercall.set(`1-1`,jreverse++);
    listsortaftercall.set(`2-1`,jreverse++);
    for(let i=2;i<=4;i++){
         listsortaftercall.set(`2-${i}`,jreverse);
    }
    jreverse++;
      for(let k=1;k<=4;k++){
       if(k!=1) {
        listsortaftercall.set(`${1}-${k}`,jreverse++);
       }
    for(let i=13;i>=3;i--){
      listsortaftercall.set(`${i}-${k}`,jreverse++);
     }   
        }
    }
    else if(data.maincard.length==12){
        
 listforfront.set(`0-1`,1);
    listforfront.set(`0-2`,1);
    listforfront.set(`1-1`,1);
    for(let i=1;i<=4;i++){
         listforfront.set(`2-${i}`,1);
    }
    let num1=data.maincard[0][data.maincard[0].length-1];
     if(num1!=1) listforfront.set(`${1}-${num1}`,1);
    for(let i=13;i>=3;i--){
        listforfront.set(`${i}-${num1}`,1);
     }   
      for(let k=1;k<=4;k++){
        if(k!=num1){
        if(k!=1) listforfront.set(`${1}-${k}`,k+1);
    for(let i=13;i>=3;i--){
       listforfront.set(`${i}-${k}`,k+1);
     }   }
        }

        let jreverse=1;
    listsortaftercall.set(`0-1`,jreverse++);
    listsortaftercall.set(`0-2`,jreverse++);
    listsortaftercall.set(`1-1`,jreverse++);
    listsortaftercall.set(`2-${num1}`,jreverse++);
    for(let i=1;i<=4;i++){
         if(i!=num1) listsortaftercall.set(`2-${i}`,jreverse);
    }
    jreverse++;
    let num=data.maincard[0][data.maincard[0].length-1];
    listsortaftercall.set(`${1}-${num}`,jreverse++);
    for(let i=13;i>=3;i--){
       listsortaftercall.set(`${i}-${num}`,jreverse++);
     }   
      for(let k=1;k<=4;k++){
        if(k!=num){
       if(k!=1) listsortaftercall.set(`${1}-${k}`,jreverse++);
    for(let i=13;i>=3;i--){
       listsortaftercall.set(`${i}-${k}`,jreverse++);
     }   }
        }
    }
    cardsendcount[data.server]=0;
        lostscore[data.server]=0;
        maincard[data.server]=data.maincard;
        for(let i=0;i<5;i++){
           if( cardonebyone[data.server][logedusers[data.server][i].ID].indexOf(data.partner)>=0){
            partner[data.server]={ID: logedusers[data.server][i].ID, card:data.partner};
        break;
           }
        }
        socket.emit('cardsortnew',maincard[data.server]);
        socket.emit('100sort',"");
        socket.broadcast.to(data.server).emit('100sort',"");
        socket.broadcast.to(data.server).emit('cardsortnew',maincard[data.server]);
        setTimeout(()=>socket.broadcast.to(data.server).emit('startgamereal',""),300);
        setTimeout(()=>socket.emit('startgamereal',""),300);
         if(!partner[data.server]) partner[data.server]={ID:"", card:data.partner};
        socket.broadcast.to(data.server).emit('calledcard_partner',{score:score[data.server].score,maincard:data.maincard,partner:data.partner});
        socket.emit('calledcard_partner',{score:score[data.server].score,maincard:data.maincard,partner:data.partner});
        while(order[data.server][0]!=buyeduser[data.server]){
            order[data.server].splice(5,0,order[data.server][0]);
            order[data.server].splice(0,1);
        }
    })
  socket.on('finishcard_partner',(data)=>{
           if(data.maincard.length==1){
    listforfront.set(`0-1`,1);
    listforfront.set(`0-2`,1);
    listforfront.set(`1-1`,1);

    for(let i=1;i<=4;i++){
        listforfront.set(`2-${i}`,1);
    }
       listforfront.set(data.maincard[0],1);
      for(let k=1;k<=4;k++){
       if(k!=1 && data.maincard[0]!=`${1}-${k}`) {
        listforfront.set(`${1}-${k}`,k+1);
       }
    for(let i=13;i>=3;i--){
        if(data.maincard[0]!=`${i}-${k}`)
        listforfront.set(`${i}-${k}`,k+1);//8-18,19-30,31-42,43-54
     }   
    }
    

    let jreverse=1;
    listsortaftercall.set(`0-1`,jreverse++);
    listsortaftercall.set(`0-2`,jreverse++);
    listsortaftercall.set(`1-1`,jreverse++);
    for(let i=1;i<=4;i++){
         listsortaftercall.set(`2-${i}`,jreverse);
    }
    jreverse++;
    listsortaftercall.set(data.maincard[0],jreverse++);
      for(let k=1;k<=4;k++){
       if(k!=1 && data.maincard[0]!=`${1}-${k}`) {
        listsortaftercall.set(`${1}-${k}`,jreverse++);
       }
    for(let i=13;i>=3;i--){
       if(data.maincard[0]!=`${i}-${k}`) listsortaftercall.set(`${i}-${k}`,jreverse++);
     }   
        }
        }
    else if(data.maincard.length==3){
    listforfront.set(`0-1`,1);
    listforfront.set(`0-2`,1);
    listforfront.set(`1-1`,1);

    for(let i=1;i<=4;i++){
        listforfront.set(`2-${i}`,1);
    }
         for(let i=0;i<3;i++){
        listforfront.set(data.maincard[i],1);
    }
      for(let k=1;k<=4;k++){

    for(let i=13;i>=3;i--){
       listforfront.set(`${i}-${k}`,k+1);//8-18,19-30,31-42,43-54
    }
}

           let jreverse=1;
    listsortaftercall.set(`0-1`,jreverse++);
    listsortaftercall.set(`0-2`,jreverse++);
    listsortaftercall.set(`1-1`,jreverse++);
    for(let i=1;i<=4;i++){
         listsortaftercall.set(`2-${i}`,jreverse);
    }
    jreverse++;
    for(let i=0;i<3;i++){
        listsortaftercall.set(data.maincard[i],jreverse);
    }
    jreverse++;
      for(let k=1;k<=4;k++){

    for(let i=13;i>=3;i--){
        listsortaftercall.set(`${i}-${k}`,jreverse++);
     }   
        }
    }
    else if(data.maincard.length==4){

    listforfront.set(`0-1`,1);
    listforfront.set(`0-2`,1);
    listforfront.set(`1-1`,1);

    for(let i=1;i<=4;i++){
        listforfront.set(`2-${i}`,1);
    }
         for(let i=0;i<4;i++){
        listforfront.set(data.maincard[i],1);
    }
       for(let k=1;k<=4;k++){
       if(k!=1 && data.maincard.indexOf(`1-${k}`)<0) {
        listforfront.set(`${1}-${k}`,k+1);
       }
    for(let i=13;i>=3;i--){
        if(data.maincard.indexOf(`${i}-${k}`)<0)
listforfront.set(`${i}-${k}`,k+1);//8-18,19-30,31-42,43-54
     }   
    }


   let jreverse=1;
    listsortaftercall.set(`0-1`,jreverse++);
    listsortaftercall.set(`0-2`,jreverse++);
    listsortaftercall.set(`1-1`,jreverse++);
    for(let i=1;i<=4;i++){
         listsortaftercall.set(`2-${i}`,jreverse);
    }
    jreverse++;
       for(let i=0;i<4;i++){
        if(data.maincard[i][0]==2) break;
        else listsortaftercall.set(data.maincard[i],jreverse);
    }
    jreverse++;
      for(let k=1;k<=4;k++){
       if(k!=1) {
        listsortaftercall.set(`${1}-${k}`,jreverse++);
       }
    for(let i=13;i>=3;i--){
       if(data.maincard[0][0]!=i) listsortaftercall.set(`${i}-${k}`,jreverse++);
     }   
        }
    }
    else if(data.maincard.length==11){

    listforfront.set(`0-1`,1);
    listforfront.set(`0-2`,1);
    listforfront.set(`1-1`,1);
     for(let i=1;i<=4;i++){
         listforfront.set(`2-${i}`,1);
    }
    for(let i=13;i>=3;i--){
       listforfront.set(`${i}-${1}`,1);
     }   
      for(let k=2;k<=4;k++){
        for(let i=13;i>=3;i--){
        listforfront.set(`${i}-${k}`,k+1);
     }   
     listforfront.set(`1-${k}`,k+1);
        }

            let jreverse=1;
    listsortaftercall.set(`0-1`,jreverse++);
    listsortaftercall.set(`0-2`,jreverse++);
    listsortaftercall.set(`1-1`,jreverse++);
    listsortaftercall.set(`2-1`,jreverse++);
    for(let i=2;i<=4;i++){
         listsortaftercall.set(`2-${i}`,jreverse);
    }
    jreverse++;
      for(let k=1;k<=4;k++){
       if(k!=1) {
        listsortaftercall.set(`${1}-${k}`,jreverse++);
       }
    for(let i=13;i>=3;i--){
      listsortaftercall.set(`${i}-${k}`,jreverse++);
     }   
        }
    }
    else if(data.maincard.length==12){
        
 listforfront.set(`0-1`,1);
    listforfront.set(`0-2`,1);
    listforfront.set(`1-1`,1);
    for(let i=1;i<=4;i++){
         listforfront.set(`2-${i}`,1);
    }
    let num1=data.maincard[0][data.maincard[0].length-1];
     if(num1!=1) listforfront.set(`${1}-${num1}`,1);
    for(let i=13;i>=3;i--){
        listforfront.set(`${i}-${num1}`,1);
     }   
      for(let k=1;k<=4;k++){
        if(k!=num1){
        if(k!=1) listforfront.set(`${1}-${k}`,k+1);
    for(let i=13;i>=3;i--){
       listforfront.set(`${i}-${k}`,k+1);
     }   }
        }

        let jreverse=1;
    listsortaftercall.set(`0-1`,jreverse++);
    listsortaftercall.set(`0-2`,jreverse++);
    listsortaftercall.set(`1-1`,jreverse++);
    listsortaftercall.set(`2-${num1}`,jreverse++);
    for(let i=1;i<=4;i++){
         if(i!=num1) listsortaftercall.set(`2-${i}`,jreverse);
    }
    jreverse++;
    let num=data.maincard[0][data.maincard[0].length-1];
    listsortaftercall.set(`${1}-${num}`,jreverse++);
    for(let i=13;i>=3;i--){
       listsortaftercall.set(`${i}-${num}`,jreverse++);
     }   
      for(let k=1;k<=4;k++){
        if(k!=num){
       if(k!=1) listsortaftercall.set(`${1}-${k}`,jreverse++);
    for(let i=13;i>=3;i--){
       listsortaftercall.set(`${i}-${k}`,jreverse++);
     }   }
        }
    }
    console.log(listsortaftercall);
        cardsendcount[data.server]=0;
        lostscore[data.server]=0;
        maincard[data.server]=data.maincard;
        for(let i=0;i<5;i++){
           if( cardonebyone[data.server][logedusers[data.server][i].ID].indexOf(data.partner)>=0){
            partner[data.server]={ID: logedusers[data.server][i].ID, card:data.partner};
        break;
           }
        }
         if(!partner[data.server]) partner[data.server]={ID:"", card:data.partner};
        socket.emit('cardsortnew',maincard[data.server]);
        socket.broadcast.to(data.server).emit('cardsortnew',maincard[data.server]);
        socket.emit('belowsend',below4[data.server]);
    
        socket.broadcast.to(data.server).emit('calledcard_partner',{score:score[data.server].score,maincard:data.maincard,partner:data.partner});
        socket.emit('calledcard_partner',{score:score[data.server].score,maincard:data.maincard,partner:data.partner});
          while(order[data.server][0]!=buyeduser[data.server]){
            order[data.server].splice(5,0,order[data.server][0]);
            order[data.server].splice(0,1);
        }
    })

  socket.on('back',(data)=>{
      if(logedusers[data.server]){
         socket.leave(data.server);
        if(data.server==data.ID){
            let mean=createdlist.indexOf({ID:data.ID});
            createdlist.splice(mean,1);
            socket.broadcast.emit('serverexit',data.server);
            socket.broadcast.emit('created',createdlist);
    }
        else for(let i=0;i<logedusers[data.server].length;i++){
            if(logedusers[data.server][i].ID==data.ID) {
                logedusers[data.server][i].checked='3';
                let mean=logedusers[data.server].indexOf({ID:data.ID,checked:'3'});
                logedusers[data.server].splice(mean, 1);
                socket.broadcast.to(data.server).emit('roomusers',logedusers[data.server]);
                    for(let i=0;i<createdlist.length;i++){
        let ID=createdlist[i].ID;
        createdlist[i].Users=logedusers[ID].length;
    }
            socket.broadcast.emit('created',createdlist);
                break;
            }
        }

        userinfo[socket.id]="";
        socket_ID.delete(data.ID);
      }
    })
    // socket.on('disconnect',()=>{
    //     if(userinfo[socket.id]){
    //           if(userinfo[socket.id][0].server==userinfo[socket.id][0].ID) 
    //             createdlist.pop({ID:userinfo[socket.id][0].ID});
    //     else for(let i=0;i<logedusers[userinfo[socket.id][0].server].length;i++){
    //         console.log(logedusers[userinfo[socket.id][0].server][i].ID);
    //         console.log(userinfo[socket.id][0]);
    //         if(logedusers[userinfo[socket.id][0].server][i].ID==userinfo[socket.id][0].ID) {
    //             logedusers[userinfo[socket.id][0].server][i].checked='3';
    //             logedusers[userinfo[socket.id][0].server].pop({ID:userinfo[socket.id][0].ID,checked:'3'});
    //             break;
    //         }
    //     }
    //     console.log(createdlist);
    //        userinfo[socket.id]="";
    // }
    // })
    socket.on('answer',(data)=>{
      socket.broadcast.to(data.server).emit('answer',data);
    })
    socket.on('offer',(data)=>{
       socket.broadcast.to(data.server).emit('offer',data);
    })
    socket.on('candidate',(data)=>{
       socket.broadcast.to(data.server).emit('candidate',data);
    })
    socket.on('messageemo',(data)=>{
      socket.emit('messageemo',data);
      socket.broadcast.to(data.server).emit('messageemo',data);
    })
})
server.listen(5000,()=>{
    console.log('server run at port 5000');
})