export default function Footer() {
  return (
    <footer className="border-t border-gray-200 dark:border-gray-800 py-6 mt-auto">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 text-center text-sm text-gray-500 dark:text-gray-400">
        <p>&copy; {new Date().getFullYear()} Tuno — 钢琴学习助手</p>
      </div>
    </footer>
  );
}
