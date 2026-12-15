import TodoApp from "./todo-app";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="mb-6 text-3xl font-bold tracking-tight">To-do list</h1>
      <TodoApp />
    </main>
  );
}
