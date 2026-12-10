export default function Who({ a }) {
  return (
    <>
      {a.by}
      {a.byEmail && (<><br /><small>{a.byEmail}</small></>)}
    </>
  );
}