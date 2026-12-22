// Importing the component registers the custom elements for every test file
import '../src/components/ck-tabs/ck-tabs';

afterEach(() => {
  document.body.innerHTML = '';
});
