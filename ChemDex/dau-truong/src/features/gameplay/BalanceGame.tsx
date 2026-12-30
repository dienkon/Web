import {BalanceForm} from "./BalanceForm";
import {scoreRound} from "./roundEngine";
import { useState } from 'react';
import { useRoomStore } from '../../store/useRoomStore';
import { useAuthStore } from '../../store/useAuthStore';
import { submitOnce } from './roundSubmission';
export default function BalanceGame({ question }: { question: any }) {
  const { currentRoom } = useRoomStore();
  const { profile } = useAuthStore();
  const [pending, setSubmitted] = useState(false);
  const [sendError, setSendError] = useState('');
  const submitted = pending || !!(profile && currentRoom &&
    currentRoom.players[profile.uid]?.submittedRound === currentRoom.currentRound);
  
  const equationStr = question.render?.equation || question.equation || '';
  async function send(answer:string){
    if(!currentRoom||!profile||submitted)return;
    setSubmitted(true);setSendError("");
    const uid=profile.uid;
    try{
      const accepted=await submitOnce(currentRoom,uid,live=>{
        const result=scoreRound(live,uid,{...question,mode:"balance"},answer,Date.now());
        const updates={score:result.score,streak:result.streak,submittedRound:result.submittedRound,
          lastAnswerCorrect:result.lastAnswerCorrect,lastAnswer:answer.split(" ").join(" : ")+
            (result.lastPartial?" (Đúng nhưng chưa tối giản)":result.lastAnswerCorrect?" (Đúng & Tối giản)":" (Sai)")};
        return Object.fromEntries(Object.entries(updates).map(([key,value])=>["players."+uid+"."+key,value]));
      });
      if(!accepted)setSendError("Lượt đã đóng hoặc đã ghi nhận đáp án.");
    }catch{setSubmitted(false);setSendError("Chưa xác nhận được đáp án. Thử lại khi có mạng.")}
  }
  return <div className="w-full min-w-0">{sendError&&<p role="alert">{sendError}</p>}
    <BalanceForm equation={equationStr} locked={submitted} submit={send}/></div>
}
