const TOOL_DEFAULTS=Object.freeze({videoSpeed:2,minThinkSec:5,maxThinkSec:15,stopOnUnknownQuestion:true,skipMasteredItems:true,keepAwake:true,retryLimit:2});
function toolConfig(input={},base=TOOL_DEFAULTS){
 const next={...TOOL_DEFAULTS,...base};
 for(const key of Object.keys(TOOL_DEFAULTS))if(input[key]!==undefined)next[key]=input[key];
 for(const key of ['videoSpeed','minThinkSec','maxThinkSec','retryLimit']){next[key]=Number(next[key]);if(!Number.isFinite(next[key]))throw new Error('Cấu hình tool không hợp lệ');}
 if(!Number.isInteger(next.retryLimit)||next.retryLimit<0||next.retryLimit>3)throw new Error('Số lần thử lại từ 0 đến 3');
 if(next.videoSpeed<0.5||next.videoSpeed>2)throw new Error('Tốc độ video từ 0.5 đến 2');
 if(next.minThinkSec<0||next.maxThinkSec<next.minThinkSec||next.maxThinkSec>120)throw new Error('Thời gian suy nghĩ từ 0 đến 120 giây, tối đa phải lớn hơn tối thiểu');
 for(const key of ['stopOnUnknownQuestion','skipMasteredItems','keepAwake'])if(typeof next[key]!=='boolean')throw new Error('Tùy chọn tool không hợp lệ');
 return next;
}
module.exports={TOOL_DEFAULTS,toolConfig};
