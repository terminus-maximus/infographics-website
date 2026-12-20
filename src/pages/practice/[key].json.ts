import { exercises, boardData, type Exercise } from '../../components/skill-academy/catalog';
export function getStaticPaths() {
  return exercises.map(map => ({ params: { key: map.lesson.key }, props: { map } }));
}
export function GET({ props }: { props: { map: Exercise } }) {
  return Response.json(boardData(props.map));
}
