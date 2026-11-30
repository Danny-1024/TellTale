// 同源标签页只传递失效通知，不能发送儿童编号、会话、口令或课堂内容。
// 重新挂载后仍要从服务端读取当前权限；不支持广播的浏览器也必须逐次验证请求。
type Change = 'account' | 'mode' | 'records' | 'share' | 'permission';
let bus: BroadcastChannel | undefined;
export function listenForChanges(listener: (event: Change) => void) {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return () => {};
  const current = new BroadcastChannel('telltale-access');
  bus = current;
  current.onmessage = ({ data }) => {
    if (['account', 'mode', 'records', 'share', 'permission'].includes(data)) listener(data);
  };
  return () => {
    if (bus === current) bus = undefined;
    current.close();
  };
}
export function invalidateTabs(event: Change) {
  bus?.postMessage(event);
}
