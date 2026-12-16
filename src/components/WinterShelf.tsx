import { useEffect, type CSSProperties } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { catalogLink, titleSearch, winterBooks } from '../data/winterBooks';
import './WinterShelf.css';

const pageSize = 6;

export default function WinterShelf({ index, choose }: { index: number; choose: (index: number) => void }) {
  const book = winterBooks[index];
  const start = Math.floor(index / pageSize) * pageSize;
  const visibleBooks = winterBooks.slice(start, start + pageSize);
  const end = start + visibleBooks.length;

  useEffect(() => {
    if (location.hash === '#books') document.getElementById('books')?.scrollIntoView();
  }, []);

  return <section id="books" tabIndex={-1} className="winter-shelf" aria-labelledby="books-title">
    <h2 id="books-title">Зимняя книжная полка</h2>
    <p className="shelf-lead">Коснитесь корешка, чтобы узнать о книге. Эти книги ждут вас в библиотеках Красногвардейского района.</p>
    <div className="shelf-layout">
      <div className="shelf-browser">
        <div className="shelf-case">
          <div id="shelf-row" className="shelf-row" role="group" aria-label="Книги на полке">
            {visibleBooks.map(({title, author, spine, color, icon: Icon}, i) =>
              <button key={author + title} type="button" className="shelf-spine"
                style={{'--cloth':color} as CSSProperties} onClick={() => choose(start + i)}
                aria-pressed={start + i === index} aria-label={author + '. ' + title} aria-controls="book-note">
                <Icon aria-hidden="true" strokeWidth={1.4} />
                <span>{spine}</span><small>{String(start + i + 1).padStart(2,'0')}</small>
              </button>
            )}
          </div>
        </div>
        <div className="shelf-pagination">
          <button type="button" aria-label="Предыдущие книги" aria-controls="shelf-row"
            disabled={start === 0} onClick={() => choose(start - pageSize)}>
            <ChevronLeft aria-hidden="true" />
          </button>
          <span aria-live="polite">Книги {start + 1}–{end} из {winterBooks.length}</span>
          <button type="button" aria-label="Следующие книги" aria-controls="shelf-row"
            disabled={end === winterBooks.length} onClick={() => choose(end)}>
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true" id="book-note">
        <article key={index} className="shelf-page" style={{'--cloth':book.color} as CSSProperties}>
          <book.icon aria-hidden="true" size={30} strokeWidth={1.4} />
          <p className="book-author">{book.author} · {book.edition}</p>
          <h3>{book.title}</h3>
          <a className="book-catalog" href={book.record ? catalogLink(book.record) : titleSearch(book)}
            target="_blank" rel="noopener noreferrer">
            {book.record ? 'Открыть на SPbLib' : 'Найти на SPbLib'}
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
          {book.alternate && <a className="book-alternate" href={catalogLink(book.alternate.record)}
            target="_blank" rel="noopener noreferrer">
            Открыть издание {book.alternate.year} года
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>}
          <p className="book-text">{book.note}</p>
          <p className="book-question">{book.question}</p>
        </article>
      </div>
    </div>
  </section>;
}
