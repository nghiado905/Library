from datetime import datetime

sample_books = [
    {'title': 'Pride and Prejudice', 'author': 'Jane Austen', 'genre': 'Fiction', 'isbn': '978-0141439518', 'quantity': 6, 'available': 6, 'created_at': datetime.now(), 'updated_at': datetime.now()},
    {'title': 'The Catcher in the Rye', 'author': 'J.D. Salinger', 'genre': 'Fiction', 'isbn': '978-0316769488', 'quantity': 4, 'available': 4, 'created_at': datetime.now(), 'updated_at': datetime.now()},
    {'title': 'Jane Eyre', 'author': 'Charlotte Brontë', 'genre': 'Fiction', 'isbn': '978-0141441146', 'quantity': 5, 'available': 5, 'created_at': datetime.now(), 'updated_at': datetime.now()},
    {'title': 'Wuthering Heights', 'author': 'Emily Brontë', 'genre': 'Fiction', 'isbn': '978-0141439556', 'quantity': 3, 'available': 3, 'created_at': datetime.now(), 'updated_at': datetime.now()},
    {'title': 'Moby-Dick', 'author': 'Herman Melville', 'genre': 'Fiction', 'isbn': '978-0142437247', 'quantity': 4, 'available': 4, 'created_at': datetime.now(), 'updated_at': datetime.now()},

    {'title': 'Sapiens: A Brief History of Humankind', 'author': 'Yuval Noah Harari', 'genre': 'Non-Fiction', 'isbn': '978-0062316097', 'quantity': 5, 'available': 5, 'created_at': datetime.now(), 'updated_at': datetime.now()},
    {'title': 'Educated', 'author': 'Tara Westover', 'genre': 'Non-Fiction', 'isbn': '978-0399590504', 'quantity': 3, 'available': 3, 'created_at': datetime.now(), 'updated_at': datetime.now()},
    {'title': 'The Immortal Life of Henrietta Lacks', 'author': 'Rebecca Skloot', 'genre': 'Non-Fiction', 'isbn': '978-1400052189', 'quantity': 4, 'available': 4, 'created_at': datetime.now(), 'updated_at': datetime.now()},
    {'title': 'Becoming', 'author': 'Michelle Obama', 'genre': 'Non-Fiction', 'isbn': '978-1524763138', 'quantity': 6, 'available': 6, 'created_at': datetime.now(), 'updated_at': datetime.now()},
    {'title': 'The Wright Brothers', 'author': 'David McCullough', 'genre': 'Non-Fiction', 'isbn': '978-1476728742', 'quantity': 3, 'available': 3, 'created_at': datetime.now(), 'updated_at': datetime.now()},

    {'title': 'Dune', 'author': 'Frank Herbert', 'genre': 'Science Fiction', 'isbn': '978-0441172719', 'quantity': 5, 'available': 5, 'created_at': datetime.now(), 'updated_at': datetime.now()},
    {'title': 'Foundation', 'author': 'Isaac Asimov', 'genre': 'Science Fiction', 'isbn': '978-0553293357', 'quantity': 4, 'available': 4, 'created_at': datetime.now(), 'updated_at': datetime.now()},
    {'title': 'Neuromancer', 'author': 'William Gibson', 'genre': 'Science Fiction', 'isbn': '978-0441569595', 'quantity': 3, 'available': 3, 'created_at': datetime.now(), 'updated_at': datetime.now()},
    {'title': 'The Martian', 'author': 'Andy Weir', 'genre': 'Science Fiction', 'isbn': '978-0553418026', 'quantity': 5, 'available': 5, 'created_at': datetime.now(), 'updated_at': datetime.now()},
    {'title': 'Brave New World', 'author': 'Aldous Huxley', 'genre': 'Science Fiction', 'isbn': '978-0060850524', 'quantity': 4, 'available': 4, 'created_at': datetime.now(), 'updated_at': datetime.now()},

    {'title': 'The Girl with the Dragon Tattoo', 'author': 'Stieg Larsson', 'genre': 'Mystery', 'isbn': '978-0307454546', 'quantity': 5, 'available': 5, 'created_at': datetime.now(), 'updated_at': datetime.now()},
    {'title': 'Gone Girl', 'author': 'Gillian Flynn', 'genre': 'Mystery', 'isbn': '978-0307588371', 'quantity': 4, 'available': 4, 'created_at': datetime.now(), 'updated_at': datetime.now()},
    {'title': 'The Da Vinci Code', 'author': 'Dan Brown', 'genre': 'Mystery', 'isbn': '978-0307474278', 'quantity': 6, 'available': 6, 'created_at': datetime.now(), 'updated_at': datetime.now()},
    {'title': 'Big Little Lies', 'author': 'Liane Moriarty', 'genre': 'Mystery', 'isbn': '978-0399587191', 'quantity': 3, 'available': 3, 'created_at': datetime.now(), 'updated_at': datetime.now()},
    {'title': 'The Silent Patient', 'author': 'Alex Michaelides', 'genre': 'Mystery', 'isbn': '978-1250301697', 'quantity': 4, 'available': 4, 'created_at': datetime.now(), 'updated_at': datetime.now()}
]

for book in sample_books:
    title = book['title']
    author = book['author']
    genre = book['genre']
    isbn = book['isbn']
    quantity = book['quantity']

print("Dữ liệu sách mẫu đã load thành công.")