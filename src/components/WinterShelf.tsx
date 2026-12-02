import { useEffect, useState, type CSSProperties } from 'react';
import { winterBooks } from '../data/winterBooks';
import './WinterShelf.css';

export default function WinterShelf() {
  const [index, choose] = useState(0);
  const book = winterBooks[index];
  useEffect(() => {
    if (location.hash === '#books') document.getElementById('books')?.scrollIntoView();
  }, []);
  return <section id="books" className="winter-shelf" aria-labelledby="books-title">
    <h2 id="books-title">Зимняя книжная полка</h2>
    <p className="shelf-lead">Коснитесь корешка, чтобы заглянуть в книгу.</p>
    <div className="shelf-layout">
      <div className="shelf-case">
        <div className="shelf-row" role="group" aria-label="Книги на полке">
          {winterBooks.map(({title, author, spine, color, icon: Icon}, i) =>
            <button key={title} type="button" className="shelf-spine"
              style={{'--cloth':color} as CSSProperties} onClick={() => choose(i)}
              aria-pressed={i === index} aria-label={author + '. ' + title} aria-controls="book-note">
              <Icon aria-hidden="true" strokeWidth={1.4} />
              <span>{spine}</span><small>{String(i+1).padStart(2,'0')}</small>
            </button>
          )}
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true" id="book-note">
        <article key={book.title} className="shelf-page" style={{'--cloth':book.color} as CSSProperties}>
          <book.icon aria-hidden="true" size={30} strokeWidth={1.4} />
          <p className="book-author">{book.author}</p>
          <h3>{book.title}</h3>
          <p className="book-text">{book.note}</p>
          <p className="book-question">{book.question}</p>
        </article>
      </div>
    </div>
  </section>;
}
